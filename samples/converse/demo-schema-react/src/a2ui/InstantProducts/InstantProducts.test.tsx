import {act, fireEvent, screen, waitFor, within} from '@testing-library/react';
import {afterEach, describe, expect, it, vi} from 'vitest';
import {SessionSearchBox} from '../../components/SessionSearchBox/SessionSearchBox.js';
import {
  answerInstantProductsShell,
  answerUnannouncedInstantProductsShell,
  createTestSession,
  findSearchBox,
  INSTANT_PRODUCTS_ID,
  instantProductsRun,
  instantProductsRunOf,
  renderWithSession,
  sseResponse,
  SHELL_SURFACE_ID,
  type ConverseHandler,
} from '../../test/session.js';
import {formatUsd, PRICE_CASES, pricesShown} from '../../test/price-cases.js';
import {SUGGESTIONS_DEBOUNCE_MS} from '../QuerySuggestions/QuerySuggestions.js';
import {ProductPagesContext, type ProductPages} from '../product-link.js';
import {INSTANT_PRODUCTS_SETTLE_MS, PRODUCTS_PANEL_MEDIA_QUERY} from './InstantProducts.js';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function stubScreen({wide}: {wide: boolean}) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: wide && query === PRODUCTS_PANEL_MEDIA_QUERY,
    media: query,
    addEventListener() {},
    removeEventListener() {},
  }));
}

const pause = () =>
  act(() => new Promise((resolve) => setTimeout(resolve, SUGGESTIONS_DEBOUNCE_MS + 50)));

async function renderSearchBox({
  wide = true,
  handler = answerInstantProductsShell,
  pages = null,
}: {wide?: boolean; handler?: ConverseHandler; pages?: ProductPages | null} = {}) {
  stubScreen({wide});
  const onSubmit = vi.fn();
  const test = createTestSession(handler);
  const dispatchAction = vi.spyOn(test.session, 'dispatchAction');
  renderWithSession(
    <ProductPagesContext.Provider value={pages}>
      <SessionSearchBox onSubmit={onSubmit} busy={false} />
    </ProductPagesContext.Provider>,
    test.session
  );
  const textarea = await findSearchBox();
  textarea.focus();
  const type = (value: string) => fireEvent.change(textarea, {target: {value}});
  const dispatchedQueries = () =>
    dispatchAction.mock.calls
      .map(([message]) => message)
      .filter((action) => 'sourceComponentId' in action && action.name === 'fetchInstantProducts')
      .map((action) => ('context' in action ? action.context?.['query'] : undefined));
  const queriesSent = () =>
    test.actions('fetchInstantProducts').map(({context}) => context['query'] as string);
  return {...test, onSubmit, textarea, type, dispatchedQueries, queriesSent};
}

const options = () =>
  screen
    .queryAllByRole('option')
    .filter((option) => option.closest('#suggestions-listbox'))
    .map((option) => option.textContent);
const productsShown = () =>
  screen.queryByRole('region', {name: /^Products for/})?.getAttribute('aria-label');
const panelShown = () =>
  screen.queryByRole('region', {name: /products for/i})?.getAttribute('aria-label');

/** Answers like `answerInstantProductsShell`, holding back `fetchInstantProducts` for `query`. */
function holdingBack(query: string): {handler: ConverseHandler; release: () => void} {
  let release!: () => void;
  const held = new Promise<void>((resolve) => (release = resolve));
  return {
    release,
    handler: async (request) => {
      if (
        request.action?.name === 'fetchInstantProducts' &&
        request.action.context['query'] === query
      ) {
        await held;
      }
      return answerInstantProductsShell(request);
    },
  };
}

describe('InstantProducts', () => {
  it("shows the first completion's products once completions arrive", async () => {
    const {type, actions} = await renderSearchBox();

    type('surf');

    await waitFor(() => expect(productsShown()).toBe('Products for surf boards'));
    expect(screen.getByText('surf boards product')).toBeDefined();
    expect(actions('fetchInstantProducts')).toEqual([
      expect.objectContaining({
        surfaceId: SHELL_SURFACE_ID,
        sourceComponentId: INSTANT_PRODUCTS_ID,
        context: {query: 'surf boards'},
      }),
    ]);
  });

  it('follows the highlight with the arrow keys, once per change', async () => {
    const {type, textarea, dispatchedQueries} = await renderSearchBox();
    type('surf');
    await waitFor(() => expect(productsShown()).toBe('Products for surf boards'));

    fireEvent.keyDown(textarea, {key: 'ArrowDown'});
    fireEvent.keyDown(textarea, {key: 'ArrowDown'});

    await waitFor(() => expect(productsShown()).toBe('Products for surf wax'));
    expect(dispatchedQueries()).toEqual(['surf boards', 'surf wax']);
  });

  it('returns to the first completion once new completions arrive', async () => {
    const {type, textarea, queriesSent} = await renderSearchBox();
    type('surf');
    await waitFor(() => expect(productsShown()).toBe('Products for surf boards'));
    fireEvent.keyDown(textarea, {key: 'ArrowDown'});
    fireEvent.keyDown(textarea, {key: 'ArrowDown'});
    await waitFor(() => expect(productsShown()).toBe('Products for surf wax'));

    type('surfx');

    await waitFor(() => expect(productsShown()).toBe('Products for surfx boards'));
    expect(queriesSent()).toEqual(['surf boards', 'surf wax', 'surfx boards']);
  });

  it('follows the pointer, and answers a query seen again from the cache', async () => {
    const {type, queriesSent, dispatchedQueries} = await renderSearchBox();
    type('surf');
    await waitFor(() => expect(productsShown()).toBe('Products for surf boards'));

    fireEvent.mouseEnter(screen.getByRole('option', {name: 'surf wax'}));
    await waitFor(() => expect(productsShown()).toBe('Products for surf wax'));
    fireEvent.mouseEnter(screen.getByRole('option', {name: 'surf boards'}));

    await waitFor(() => expect(productsShown()).toBe('Products for surf boards'));
    expect(dispatchedQueries()).toEqual(['surf boards', 'surf wax', 'surf boards']);
    expect(queriesSent()).toEqual(['surf boards', 'surf wax']);
  });

  it('sends only the highlight it settles on', async () => {
    const {type, dispatchedQueries, queriesSent} = await renderSearchBox();
    type('surf');
    await waitFor(() => expect(productsShown()).toBe('Products for surf boards'));

    fireEvent.mouseEnter(screen.getByRole('option', {name: 'surf wax'}));
    await act(() => new Promise((resolve) => setTimeout(resolve, INSTANT_PRODUCTS_SETTLE_MS / 2)));
    fireEvent.mouseEnter(screen.getByRole('option', {name: 'surf boards'}));
    await pause();

    expect(dispatchedQueries()).not.toContain('surf wax');
    expect(queriesSent()).toEqual(['surf boards']);
  });

  it('draws no products answering another query than the highlighted one', async () => {
    const {type} = await renderSearchBox({
      handler: (request) =>
        request.action?.name === 'fetchInstantProducts'
          ? sseResponse(instantProductsRun(SHELL_SURFACE_ID, 'kayaks', ['kayak']))
          : answerInstantProductsShell(request),
    });

    type('surf');
    await waitFor(() => expect(options()).toEqual(['surf boards', 'surf wax']));
    await pause();

    expect(productsShown()).toBeUndefined();
    expect(screen.queryByText('kayak')).toBeNull();
  });

  it('sends nothing for an empty or blank query', async () => {
    const {type, dispatchedQueries} = await renderSearchBox();

    type('   ');
    await pause();

    expect(dispatchedQueries()).toEqual([]);
  });

  it('sends nothing once the input is submitted', async () => {
    const {type, textarea, onSubmit, dispatchedQueries} = await renderSearchBox();
    type('surf');
    await waitFor(() => expect(productsShown()).toBe('Products for surf boards'));

    fireEvent.keyDown(textarea, {key: 'Enter', code: 'Enter'});
    fireEvent.focus(textarea);
    await pause();

    expect(onSubmit).toHaveBeenCalledWith('surf');
    expect(productsShown()).toBeUndefined();
    expect(dispatchedQueries()).toEqual(['surf boards']);
  });

  it('shows and sends nothing on small screens, where the suggestions stay', async () => {
    const {type, dispatchedQueries} = await renderSearchBox({wide: false});

    type('surf');
    await waitFor(() => expect(options()).toEqual(['surf boards', 'surf wax']));
    await pause();

    expect(productsShown()).toBeUndefined();
    expect(dispatchedQueries()).toEqual([]);
  });
  it('holds its place with a skeleton until the first answer', async () => {
    const {handler, release} = holdingBack('surf boards');
    const {type} = await renderSearchBox({handler});

    type('surf');

    await waitFor(() => expect(panelShown()).toBe('Loading products for surf boards'));
    expect(screen.getByLabelText('Loading products').children).toHaveLength(4);
    release();
    await waitFor(() => expect(productsShown()).toBe('Products for surf boards'));
    expect(screen.queryByLabelText('Loading products')).toBeNull();
  });

  it('keeps the previous products while the next highlight loads', async () => {
    const {handler, release} = holdingBack('surf wax');
    const {type} = await renderSearchBox({handler});
    type('surf');
    await waitFor(() => expect(productsShown()).toBe('Products for surf boards'));

    fireEvent.mouseEnter(screen.getByRole('option', {name: 'surf wax'}));

    await waitFor(() => expect(panelShown()).toBe('Loading products for surf wax'));
    expect(screen.getByText('surf boards product').closest('[inert]')).not.toBeNull();
    expect(screen.queryByLabelText('Loading products')).toBeNull();
    release();
    await waitFor(() => expect(productsShown()).toBe('Products for surf wax'));
    expect(screen.queryByText('surf boards product')).toBeNull();
  });

  it('says so when the highlighted query has no products', async () => {
    const {type} = await renderSearchBox({
      handler: (request) =>
        request.action?.name === 'fetchInstantProducts'
          ? sseResponse(
              instantProductsRun(SHELL_SURFACE_ID, String(request.action.context['query']), [])
            )
          : answerInstantProductsShell(request),
    });

    type('surf');

    await waitFor(() => expect(panelShown()).toBe('No products for surf boards'));
  });

  it('says there are no products once their request fails', async () => {
    const {type} = await renderSearchBox({
      handler: (request) =>
        request.action?.name === 'fetchInstantProducts'
          ? new Response('Unavailable', {status: 503})
          : answerInstantProductsShell(request),
    });

    type('surf');

    await waitFor(() => expect(panelShown()).toBe('No products for surf boards'));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('keeps saying there are no products while the session sends an ordinary action', async () => {
    const {type, session} = await renderSearchBox({
      handler: (request) =>
        request.action?.name === 'fetchInstantProducts'
          ? new Response('Unavailable', {status: 503})
          : answerInstantProductsShell(request),
    });
    type('surf');
    await waitFor(() => expect(panelShown()).toBe('No products for surf boards'));

    await act(() =>
      session.dispatchAction({
        name: 'removeRecentQuery',
        surfaceId: SHELL_SURFACE_ID,
        sourceComponentId: 'query_suggestions',
        context: {query: 'surf'},
      })
    );

    expect(session.request).toBeUndefined();
    expect(panelShown()).toBe('No products for surf boards');
  });

  it('loads a failed query highlighted again, rather than saying it has no products', async () => {
    const {type, textarea, queriesSent} = await renderSearchBox({
      handler: (request) =>
        request.action?.name === 'fetchInstantProducts' &&
        request.action.context['query'] === 'surf boards'
          ? new Response('Unavailable', {status: 503})
          : answerInstantProductsShell(request),
    });
    type('surf');
    await waitFor(() => expect(panelShown()).toBe('No products for surf boards'));

    fireEvent.keyDown(textarea, {key: 'ArrowDown'});
    fireEvent.keyDown(textarea, {key: 'ArrowDown'});
    fireEvent.keyDown(textarea, {key: 'ArrowUp'});

    expect(panelShown()).toBe('Loading products for surf boards');
    await pause();
    expect(queriesSent()).toEqual(['surf boards', 'surf boards']);
    expect(panelShown()).toBe('No products for surf boards');
  });

  it('shows no panel and sends no products when the producer does not announce them as concurrent', async () => {
    const {type, session, queriesSent} = await renderSearchBox({
      handler: answerUnannouncedInstantProductsShell,
    });
    type('surf');
    await waitFor(() => expect(options()).toEqual(['surf boards', 'surf wax']));

    await pause();

    expect(session.isConcurrent({surfaceId: SHELL_SURFACE_ID, name: 'fetchInstantProducts'})).toBe(
      false
    );
    expect(panelShown()).toBeUndefined();
    expect(queriesSent()).toEqual([]);
  });

  it('ignores the failure of a query highlighted again before it settles', async () => {
    let failFirst!: () => void;
    const firstHeld = new Promise<void>((resolve) => (failFirst = resolve));
    let firstSent = false;
    const {type, textarea, queriesSent} = await renderSearchBox({
      handler: async (request, signal) => {
        if (request.action?.name === 'fetchInstantProducts' && !firstSent) {
          firstSent = true;
          await firstHeld;
          return new Response('Unavailable', {status: 503});
        }
        return answerInstantProductsShell(request, signal);
      },
    });
    type('surf');
    await waitFor(() => expect(panelShown()).toBe('Loading products for surf boards'));
    await waitFor(() => expect(firstSent).toBe(true));

    fireEvent.keyDown(textarea, {key: 'ArrowDown'});
    fireEvent.keyDown(textarea, {key: 'ArrowDown'});
    fireEvent.keyDown(textarea, {key: 'ArrowUp'});
    await act(async () => failFirst());
    await act(() => new Promise((resolve) => setTimeout(resolve, 0)));

    expect(panelShown()).toBe('Loading products for surf boards');
    await waitFor(() => expect(productsShown()).toBe('Products for surf boards'));
    expect(queriesSent()).toEqual(['surf boards', 'surf boards']);
  });

  it('keeps loading, with no timeout, while the answer is slow', async () => {
    vi.useFakeTimers({shouldAdvanceTime: true});
    const {type} = await renderSearchBox({
      handler: (request) =>
        request.action?.name === 'fetchInstantProducts'
          ? new Promise<Response>(() => {})
          : answerInstantProductsShell(request),
    });
    type('surf');
    await waitFor(() => expect(panelShown()).toBe('Loading products for surf boards'));

    await act(() => vi.advanceTimersByTimeAsync(30_000));

    expect(panelShown()).toBe('Loading products for surf boards');
  });

  it('loads the next highlight after a failure, rather than saying it has no products', async () => {
    const {release, handler} = holdingBack('surf wax');
    const {type, textarea} = await renderSearchBox({
      handler: (request) =>
        request.action?.name === 'fetchInstantProducts' &&
        request.action.context['query'] === 'surf boards'
          ? new Response('Unavailable', {status: 503})
          : handler(request),
    });
    type('surf');
    await waitFor(() => expect(panelShown()).toBe('No products for surf boards'));

    fireEvent.keyDown(textarea, {key: 'ArrowDown'});
    fireEvent.keyDown(textarea, {key: 'ArrowDown'});

    await waitFor(() => expect(panelShown()).toBe('Loading products for surf wax'));
    release();
    await waitFor(() => expect(productsShown()).toBe('Products for surf wax'));
  });
});

describe('InstantProducts keyboard navigation', () => {
  const productOptions = () =>
    screen
      .queryAllByRole('option')
      .filter((option) => option.closest('#suggestions-aside-listbox'));

  it('lists the products of the highlighted suggestion, which the right arrow reaches', async () => {
    const {type, textarea, dispatchedQueries} = await renderSearchBox();
    type('surf');
    await waitFor(() => expect(productsShown()).toBe('Products for surf boards'));
    fireEvent.keyDown(textarea, {key: 'ArrowDown'});
    fireEvent.keyDown(textarea, {key: 'ArrowDown'});
    await waitFor(() => expect(productsShown()).toBe('Products for surf wax'));

    fireEvent.keyDown(textarea, {key: 'ArrowRight'});

    expect(
      screen.getByRole('listbox', {name: 'Instant products'}).contains(productOptions()[0])
    ).toBe(true);
    expect(textarea.getAttribute('aria-activedescendant')).toBe('instant-product-surf wax product');
    expect(productOptions()[0].getAttribute('aria-selected')).toBe('true');
    expect(productsShown()).toBe('Products for surf wax');
    expect(dispatchedQueries()).toEqual(['surf boards', 'surf wax']);
  });

  it('opens the highlighted product on Enter, as a click does', async () => {
    const open = vi.fn();
    vi.stubGlobal('open', open);
    const {type, textarea, onSubmit} = await renderSearchBox();
    type('surf');
    await waitFor(() => expect(productsShown()).toBe('Products for surf boards'));

    fireEvent.keyDown(textarea, {key: 'ArrowDown'});
    fireEvent.keyDown(textarea, {key: 'ArrowRight'});
    fireEvent.keyDown(textarea, {key: 'Enter'});

    expect(open).toHaveBeenCalledWith(
      'https://example.com/surf%20boards%20product',
      '_blank',
      'noopener,noreferrer'
    );
    expect(onSubmit).not.toHaveBeenCalled();

    fireEvent.focus(textarea);
    await waitFor(() => expect(productsShown()).toBe('Products for surf boards'));
    fireEvent.click(productOptions()[0]);
    expect(open).toHaveBeenCalledTimes(2);
  });

  it("opens the highlighted product's page in the app when the app has product pages", async () => {
    const open = vi.fn();
    vi.stubGlobal('open', open);
    const pages = {href: (id: string) => `/?product=${id}`, keep: vi.fn(), open: vi.fn()};
    const {type, textarea} = await renderSearchBox({pages});
    type('surf');
    await waitFor(() => expect(productsShown()).toBe('Products for surf boards'));

    fireEvent.keyDown(textarea, {key: 'ArrowDown'});
    fireEvent.keyDown(textarea, {key: 'ArrowRight'});
    fireEvent.keyDown(textarea, {key: 'Enter'});

    expect(pages.open).toHaveBeenCalledWith(
      expect.objectContaining({
        productId: 'surf boards product',
        clickUri: 'https://example.com/surf%20boards%20product',
      })
    );
    expect(open).not.toHaveBeenCalled();
  });

  it('sends nothing more once the shopper comes back from an opened product', async () => {
    vi.stubGlobal('open', vi.fn());
    const {type, textarea, actions, queriesSent} = await renderSearchBox();
    type('surf');
    await waitFor(() => expect(productsShown()).toBe('Products for surf boards'));
    fireEvent.keyDown(textarea, {key: 'ArrowDown'});
    fireEvent.keyDown(textarea, {key: 'ArrowDown'});
    await waitFor(() => expect(queriesSent()).toEqual(['surf boards', 'surf wax']));
    fireEvent.keyDown(textarea, {key: 'ArrowRight'});
    fireEvent.keyDown(textarea, {key: 'Enter'});

    fireEvent.blur(textarea);
    fireEvent.focus(textarea);
    await pause();

    expect(actions('fetchSuggestions').map(({context}) => context['query'])).toEqual(['', 'surf']);
    expect(queriesSent()).toEqual(['surf boards', 'surf wax']);
    expect(productsShown()).toBe('Products for surf wax');
  });

  it('leaves the right arrow to the caret on small screens', async () => {
    const {type, textarea} = await renderSearchBox({wide: false});
    type('surf');
    await waitFor(() => expect(options()).toEqual(['surf boards', 'surf wax']));
    fireEvent.keyDown(textarea, {key: 'ArrowDown'});

    expect(fireEvent.keyDown(textarea, {key: 'ArrowRight'})).toBe(true);
    expect(textarea.getAttribute('aria-activedescendant')).toBe('suggestion-item-completion-0');
  });
});

describe('InstantProducts children', () => {
  const children = [
    {
      permanentid: 'board-white',
      analyticsRef: '',
      ec_name: 'Surf board, white',
      ec_price: 400,
      clickUri: 'https://example.com/board-white',
      additionalFields: {},
    },
    {
      permanentid: 'board-blue',
      analyticsRef: '',
      ec_name: 'Surf board, blue',
      ec_price: 420,
      clickUri: 'https://example.com/board-blue',
      additionalFields: {},
    },
  ];
  const answerWithGroups: ConverseHandler = (request) =>
    request.action?.name === 'fetchInstantProducts'
      ? sseResponse(
          instantProductsRunOf(request.action.surfaceId!, String(request.action.context['query']), [
            {...children[0], children, totalNumberOfChildren: 3},
          ])
        )
      : answerInstantProductsShell(request);

  it('picks a child on click without opening it, then opens the child the option shows', async () => {
    const open = vi.fn();
    vi.stubGlobal('open', open);
    const {type} = await renderSearchBox({handler: answerWithGroups});
    type('surf');
    const option = await screen.findByRole('option', {name: /Surf board, white/});
    expect(within(option).getByText('1 more product')).toBeDefined();
    expect(within(option).queryByRole('button')).toBeNull();

    fireEvent.click(within(option).getByTitle('Surf board, blue'));
    expect(open).not.toHaveBeenCalled();
    expect(screen.getByRole('option', {name: /^Surf board, blue/})).toBe(option);
    expect(option.id).toBe('instant-product-board-white');

    fireEvent.click(option);
    expect(open).toHaveBeenCalledWith(
      'https://example.com/board-blue',
      '_blank',
      'noopener,noreferrer'
    );
  });

  it('keeps the pick when the cache answers the same product again', async () => {
    const {type, dispatchedQueries, queriesSent} = await renderSearchBox({
      handler: answerWithGroups,
    });
    type('surf');
    await screen.findByRole('option', {name: /Surf board, white/});
    fireEvent.mouseEnter(screen.getByRole('option', {name: 'surf wax'}));
    fireEvent.mouseEnter(screen.getByRole('option', {name: 'surf boards'}));
    const option = await screen.findByRole('option', {name: /Surf board, white/});
    fireEvent.mouseEnter(within(option).getByTitle('Surf board, blue'));
    expect(option.textContent).toContain('$420.00');

    await waitFor(() => expect(dispatchedQueries()).toEqual(['surf boards', 'surf boards']));
    // The renderer keeps an unchanged product as the same object, so the pick stays.
    expect(option.textContent).toContain('$420.00');
    expect(queriesSent()).toEqual(['surf boards']);
  });
});

describe('InstantProducts prices', () => {
  // Its props schema rejects a null price, so the panel never renders such a product.
  const numericCases = PRICE_CASES.filter(({prices}) => !Object.values(prices).includes(null));

  it.each(numericCases)('shows only the displayed price for $case', async ({prices, price}) => {
    const answerWithPrices: ConverseHandler = (request) =>
      request.action?.name === 'fetchInstantProducts'
        ? sseResponse(
            instantProductsRunOf(
              request.action.surfaceId!,
              String(request.action.context['query']),
              [
                {
                  permanentid: 'board',
                  analyticsRef: '',
                  ec_name: 'Surf board',
                  clickUri: 'https://example.com/board',
                  additionalFields: {},
                  ...prices,
                },
              ]
            )
          )
        : answerInstantProductsShell(request);
    const {type} = await renderSearchBox({handler: answerWithPrices});
    type('surf');

    const option = await screen.findByRole('option', {name: /Surf board/});
    expect(pricesShown(option)).toEqual([formatUsd(price)]);
  });
});
