import {act, cleanup, fireEvent, render, screen, waitFor, within} from '@testing-library/react';
import {afterEach, describe, expect, it, vi, type Mock} from 'vitest';
import {CONVERSE_CATALOG_ID} from '@coveo/converse-schema/zod3';
import {AppShell} from './AppShell.js';
import {createProductSnapshots} from './ProductPage/product-snapshots.js';
import {renderProductCardCartActions} from '../cart/AddToCartControl/product-card-cart-actions.js';
import type {PurchaseResult} from '../cart/cart-api.js';
import {CartProvider} from '../cart/CartProvider.js';
import {EMPTY_CART} from '../cart/cart-store.js';
import {ProductCardActionsContext} from '../a2ui/ProductCard/product-card-actions.js';
import {SessionProvider} from '../context/session.js';
import {createConversationStorage} from '../conversations/conversation-storage.js';
import {getSampleConfiguration} from '../env.js';
import {cartWith, createFakeCartStore} from '../test/fake-cart-store.js';
import {memoryStorage} from '../test/memory-storage.js';
import {
  answerShell,
  createTestSessionFactory,
  findSearchBox,
  run,
  shellRun,
  sseResponse,
  type ConverseHandler,
} from '../test/session.js';

/**
 * The page actions of the sample's own pages through a real session: the product page sends
 * `productView`, the product page and the cart `updateCart`, and the cart `purchase`, each with no
 * surface and no `analyticsRef`.
 */

afterEach(() => {
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const WAX = {
  permanentid: 'wax',
  analyticsRef: 'djE.d2F4',
  ec_name: 'Wax',
  ec_brand: 'Sticky',
  ec_price: 5,
  clickUri: 'https://example.com/wax',
  additionalFields: {},
};

const CART = cartWith({productId: 'kayak', name: 'Kayak', unitPrice: 500, quantity: 1});

const ORDER: PurchaseResult = {
  currency: 'USD',
  products: [{product: {productId: 'kayak', name: 'Kayak', price: 500}, quantity: 1}],
  transaction: {id: 'order-42', revenue: 500},
  purchasedAt: '2026-11-11T00:00:00.000Z',
  cart: CART,
};

const PAGE_ACTIONS = ['productView', 'updateCart', 'purchase'];

function carouselRun(surfaceId: string): object[] {
  return run(
    [
      {
        version: '1.0',
        createSurface: {
          surfaceId,
          catalogId: CONVERSE_CATALOG_ID,
          components: [
            {
              id: 'root',
              component: 'ProductCarousel',
              heading: 'Waxes',
              products: {'@path': '/state/root/products'},
            },
          ],
        },
      },
      {version: '1.0', updateDataModel: {surfaceId, path: '/state/root/products', value: [WAX]}},
    ],
    {concurrentActions: {[surfaceId]: {productClick: {logOnly: true}, updateCart: {logOnly: true}}}}
  );
}

const handler: ConverseHandler = (request, signal) => {
  if (request.message === 'wax') return sseResponse(carouselRun('answer-1'));
  if (request.action && request.action.name !== 'initialize') return sseResponse(run([]));
  return answerShell(request, signal);
};

function renderApp({
  answer = handler,
  storage = memoryConversationStorage(),
}: {answer?: ConverseHandler; storage?: ReturnType<typeof memoryConversationStorage>} = {}) {
  const test = createTestSessionFactory(answer);
  const store = createFakeCartStore({cart: CART});
  store.purchase = vi.fn(async () => {
    store.set({cart: EMPTY_CART});
    return ORDER;
  });
  render(
    <CartProvider store={store}>
      <ProductCardActionsContext.Provider value={renderProductCardCartActions}>
        <SessionProvider createSession={test.create} storage={storage}>
          <AppShell />
        </SessionProvider>
      </ProductCardActionsContext.Provider>
    </CartProvider>
  );
  return {...test, store};
}

function memoryConversationStorage() {
  const local = memoryStorage();
  const session = memoryStorage();
  return createConversationStorage({local: () => local, session: () => session});
}

/** The page actions `fetch` has received: no surface, and whether they outlive the page. */
function pageRequests() {
  return (fetch as Mock<typeof fetch>).mock.calls.flatMap(([, init]) => {
    const {action} = JSON.parse(String(init?.body)) as {
      action: Record<string, unknown> | null;
    };
    return action && PAGE_ACTIONS.includes(action.name as string) && !('surfaceId' in action)
      ? [
          {
            name: action.name,
            context: action.context,
            sourceComponentId: action.sourceComponentId,
            keepalive: init?.keepalive,
          },
        ]
      : [];
  });
}

async function ask(prompt: string, surfaceId: string) {
  const textarea = await findSearchBox();
  fireEvent.change(textarea, {target: {value: prompt}});
  fireEvent.keyDown(textarea, {key: 'Enter', code: 'Enter'});
  return screen.findByLabelText(`A2-UI surface ${surfaceId}`);
}

describe('AppShell page actions', () => {
  it("opens a product's page from the conversation, which sends productView, and goes back to the conversation", async () => {
    renderApp();
    const answer = await ask('wax', 'answer-1');
    const conversation = answer.closest('.view-panel')!;

    fireEvent.click(await within(answer).findByRole('link', {name: 'Wax'}));

    expect(await screen.findByRole('heading', {level: 1, name: 'Wax'})).toBeDefined();
    expect(window.location.search).toBe('?product=wax');
    expect(conversation.classList.contains('view-panel--covered')).toBe(true);
    expect(conversation.hasAttribute('inert')).toBe(true);
    expect(answer.isConnected).toBe(true);
    await waitFor(() =>
      expect(pageRequests()).toEqual([
        {
          name: 'productView',
          context: {productId: 'wax', name: 'Wax', price: 5},
          sourceComponentId: undefined,
          keepalive: true,
        },
      ])
    );

    fireEvent.click(screen.getByRole('link', {name: '← Back to the conversation'}));

    expect(screen.queryByRole('heading', {level: 1, name: 'Wax'})).toBeNull();
    expect(window.location.search).toBe('');
    expect(conversation.classList.contains('view-panel--covered')).toBe(false);
    expect(conversation.hasAttribute('inert')).toBe(false);
  });

  it("returns the focus to the product's link back in the conversation, and to the conversation's panel when no element had it", async () => {
    renderApp();
    const answer = await ask('wax', 'answer-1');
    const conversation = answer.closest<HTMLElement>('.view-panel')!;
    const link = await within(answer).findByRole('link', {name: 'Wax'});
    link.focus();

    fireEvent.click(link);
    expect(document.activeElement).toBe(
      await screen.findByRole('heading', {level: 1, name: 'Wax'})
    );
    fireEvent.click(screen.getByRole('link', {name: '← Back to the conversation'}));

    expect(document.activeElement).toBe(link);

    link.blur();
    act(() => {
      window.history.pushState(null, '', '/?product=wax');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    expect(await screen.findByRole('heading', {level: 1, name: 'Wax'})).toBeDefined();
    fireEvent.click(screen.getByRole('link', {name: '← Back to the conversation'}));

    expect(document.activeElement).toBe(conversation);
    expect(screen.getByLabelText('Prompt').getAttribute('aria-expanded')).toBe('false');
    link.focus();
    expect(conversation.hasAttribute('tabindex')).toBe(false);
  });

  it("sends updateCart from the product page's add-to-cart control, with no analyticsRef", async () => {
    const {store} = renderApp();
    const answer = await ask('wax', 'answer-1');
    fireEvent.click(await within(answer).findByRole('link', {name: 'Wax'}));
    const page = (await screen.findByRole('heading', {level: 1, name: 'Wax'})).closest('article')!;

    fireEvent.click(within(page).getByRole('button', {name: 'Add to cart, Wax'}));

    expect(store.add).toHaveBeenCalledWith(expect.objectContaining({productId: 'wax'}), 1);
    await waitFor(() =>
      expect(pageRequests().map(({name, context}) => ({name, context}))).toEqual([
        {name: 'productView', context: {productId: 'wax', name: 'Wax', price: 5}},
        {
          name: 'updateCart',
          context: {productId: 'wax', name: 'Wax', price: 5, quantity: 1, operation: 'add'},
        },
      ])
    );
  });

  it('sends updateCart from the cart, and purchase once the order is placed', async () => {
    renderApp();
    await findSearchBox();
    fireEvent.click(screen.getByRole('button', {name: /^Cart,/}));

    fireEvent.click(screen.getByRole('button', {name: 'Add one Kayak'}));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', {name: 'Purchase'}));
    });

    await waitFor(() =>
      expect(pageRequests().map(({name, context}) => ({name, context}))).toEqual([
        {
          name: 'updateCart',
          context: {productId: 'kayak', name: 'Kayak', price: 500, quantity: 1, operation: 'add'},
        },
        {
          name: 'purchase',
          context: {
            products: [{productId: 'kayak', name: 'Kayak', price: 500, quantity: 1}],
            transaction: {id: 'order-42', revenue: 500},
          },
        },
      ])
    );
  });

  it("sends purchase from an expired conversation too, with the conversation's keys", async () => {
    const storage = memoryConversationStorage();
    renderApp({storage});
    await ask('wax', 'answer-1');
    await waitFor(() => expect(storage.load(storage.list()[0]?.id ?? '')?.turns).toHaveLength(1));
    cleanup();

    const replacedKeys = {conversationSessionId: 'session-2', conversationToken: 'token-2'};
    const {requests} = renderApp({
      storage,
      answer: (request, signal) =>
        request.action?.name === 'initialize'
          ? sseResponse(
              shellRun().map((event) => ('threadId' in event ? {...event, ...replacedKeys} : event))
            )
          : handler(request, signal),
    });
    await screen.findByText(/This conversation expired/);
    fireEvent.click(screen.getByRole('button', {name: /^Cart,/}));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', {name: 'Purchase'}));
    });

    await waitFor(() =>
      expect(
        requests
          .filter(({action}) => action?.name === 'purchase')
          .map(({conversationSessionId}) => conversationSessionId)
      ).toEqual(['session-1'])
    );
  });

  it('shows the product page its address names, as after a reload, until another conversation opens', async () => {
    createProductSnapshots({scope: getSampleConfiguration().organizationId}).keep({
      productId: 'wax',
      name: 'Wax',
      price: 5,
    });
    window.history.replaceState(null, '', '/?product=wax');
    renderApp();

    expect(await screen.findByRole('heading', {level: 1, name: 'Wax'})).toBeDefined();
    await waitFor(() => expect(pageRequests().map(({name}) => name)).toEqual(['productView']));

    fireEvent.click(screen.getByRole('button', {name: 'Conversations'}));
    fireEvent.click(await screen.findByRole('button', {name: /New conversation/}));

    await waitFor(() => expect(screen.queryByRole('heading', {level: 1, name: 'Wax'})).toBeNull());
    expect(window.location.search).toBe('');
  });
});
