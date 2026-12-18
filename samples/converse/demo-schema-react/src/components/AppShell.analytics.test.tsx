import {fireEvent, render, screen, waitFor, within} from '@testing-library/react';
import {afterEach, describe, expect, it, vi, type Mock} from 'vitest';
import {CONVERSE_CATALOG_ID} from '@coveo/converse-schema/zod3';
import {AppShell} from './AppShell.js';
import {renderProductCardCartActions} from '../cart/AddToCartControl/product-card-cart-actions.js';
import {CartProvider} from '../cart/CartProvider.js';
import {ProductCardActionsContext} from '../a2ui/ProductCard/product-card-actions.js';
import {SessionProvider} from '../context/session.js';
import {createFakeCartStore} from '../test/fake-cart-store.js';
import {
  answerShell,
  createTestSession,
  findSearchBox,
  run,
  sseResponse,
  streamingResponse,
  type ConverseHandler,
} from '../test/session.js';

/**
 * The analytics actions through a real session, as the producer announces them: log-only, so the
 * session sends each one at once, beside a turn that streams, with `keepalive`.
 */

vi.mock('./TopBar/TopBar.js', () => ({TopBar: () => null}));

afterEach(() => {
  vi.unstubAllGlobals();
});

const BOARD = {
  permanentid: 'board',
  analyticsRef: 'djE.Ym9hcmQ',
  ec_name: 'Surfboard',
  ec_price: 350,
  clickUri: 'https://example.com/board',
  additionalFields: {},
};

const WAX = {
  permanentid: 'wax',
  analyticsRef: 'djE.d2F4',
  ec_name: 'Wax',
  ec_price: 5,
  clickUri: 'https://example.com/wax',
  additionalFields: {},
};

const MANUAL = {
  title: 'Owner manual',
  clickUri: 'https://example.com/manual.pdf',
  analyticsRef: 'djE.bWFudWFs',
};

function logOnly(surfaceId: string, ...names: string[]): Record<string, unknown> {
  return {
    concurrentActions: {
      [surfaceId]: Object.fromEntries(names.map((name) => [name, {logOnly: true}])),
    },
  };
}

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
              heading: 'Boards',
              products: {'@path': '/state/root/products'},
            },
          ],
        },
      },
      {version: '1.0', updateDataModel: {surfaceId, path: '/state/root/products', value: [WAX]}},
    ],
    logOnly(surfaceId, 'productClick', 'updateCart')
  );
}

function researchCardRun(surfaceId: string): object[] {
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
              component: 'ProductResearchCard',
              product: {'@path': '/state/root/product'},
              summary: {'@path': '/state/root/summary'},
              bullets: {'@path': '/state/root/bullets'},
              relatedDocuments: {'@path': '/state/root/relatedDocuments'},
            },
          ],
        },
      },
      {
        version: '1.0',
        updateDataModel: {
          surfaceId,
          path: '/state/root',
          value: {
            product: BOARD,
            summary: 'A board for every wave.',
            bullets: [],
            relatedDocuments: [MANUAL],
          },
        },
      },
    ],
    logOnly(surfaceId, 'productClick', 'updateCart', 'documentClick')
  );
}

/** A turn with a carousel, then one with a research card whose answer streams until `finish`. */
function renderStreamingConversation() {
  const streaming = streamingResponse(researchCardRun('answer-2'));
  const handler: ConverseHandler = (request, signal) => {
    if (request.message === 'boards') return sseResponse(carouselRun('answer-1'));
    if (request.message === 'which one?') return streaming.response;
    if (
      request.action &&
      ['productClick', 'updateCart', 'documentClick'].includes(request.action.name)
    ) {
      return sseResponse(run([]));
    }
    return answerShell(request, signal);
  };
  const test = createTestSession(handler);
  render(
    <CartProvider store={createFakeCartStore()}>
      <ProductCardActionsContext.Provider value={renderProductCardCartActions}>
        <SessionProvider session={test.session}>
          <AppShell />
        </SessionProvider>
      </ProductCardActionsContext.Provider>
    </CartProvider>
  );
  return {...test, finish: streaming.finish};
}

async function ask(prompt: string, surfaceId: string) {
  const textarea = await findSearchBox();
  fireEvent.change(textarea, {target: {value: prompt}});
  fireEvent.keyDown(textarea, {key: 'Enter', code: 'Enter'});
  return screen.findByLabelText(`A2-UI surface ${surfaceId}`);
}

/** The analytics requests `fetch` has received: their action and whether they outlive the page. */
function analyticsRequests() {
  return (fetch as Mock<typeof fetch>).mock.calls.flatMap(([, init]) => {
    const {action} = JSON.parse(String(init?.body)) as {
      action: {name: string; sourceComponentId?: string; context: unknown} | null;
    };
    return action && ['productClick', 'updateCart', 'documentClick'].includes(action.name)
      ? [{name: action.name, context: action.context, keepalive: init?.keepalive}]
      : [];
  });
}

describe('AppShell analytics actions', () => {
  it('sends each click at once while an answer streams, with keepalive, and lets the link open', async () => {
    const {session, finish} = renderStreamingConversation();
    await ask('boards', 'answer-1');
    await waitFor(() => expect(session.getSnapshot().request).toBeUndefined());
    const answer = await ask('which one?', 'answer-2');
    const productLink = await within(answer).findByRole('link', {name: 'Surfboard'});
    expect(session.getSnapshot().request?.kind).toBe('prompt');

    fireEvent.click(productLink, {button: 1});
    // Read before awaiting anything: a link that navigates away has already started the request.
    const sentInHandler = analyticsRequests();
    const documentNavigates = fireEvent.click(
      within(answer).getByRole('link', {name: 'Owner manual'})
    );
    fireEvent.click(productLink);

    expect(documentNavigates).toBe(true);
    expect(screen.getByRole('heading', {level: 1, name: 'Surfboard'})).toBeDefined();
    expect(sentInHandler).toEqual([
      {
        name: 'productClick',
        context: {
          productId: 'board',
          name: 'Surfboard',
          price: 350,
          position: 1,
          analyticsRef: 'djE.Ym9hcmQ',
        },
        keepalive: true,
      },
    ]);
    expect(analyticsRequests()).toEqual([
      expect.objectContaining({name: 'productClick'}),
      {
        name: 'documentClick',
        context: {
          title: 'Owner manual',
          url: 'https://example.com/manual.pdf',
          analyticsRef: 'djE.bWFudWFs',
        },
        keepalive: true,
      },
      expect.objectContaining({name: 'productClick'}),
    ]);
    expect(session.getSnapshot().request?.kind).toBe('prompt');

    finish();
    await waitFor(() => expect(session.getSnapshot().request).toBeUndefined());
    expect(session.getSnapshot().turns.at(-1)?.status).toBe('complete');
  });

  it("sends a cart change from an earlier turn's product while the next answer streams", async () => {
    const {session, finish} = renderStreamingConversation();
    const earlier = await ask('boards', 'answer-1');
    await waitFor(() => expect(session.getSnapshot().request).toBeUndefined());
    await ask('which one?', 'answer-2');
    expect(session.getSnapshot().request?.kind).toBe('prompt');

    fireEvent.click(within(earlier).getByRole('button', {name: 'Add to cart, Wax'}));

    expect(analyticsRequests()).toEqual([
      {
        name: 'updateCart',
        context: {
          productId: 'wax',
          name: 'Wax',
          price: 5,
          quantity: 1,
          operation: 'add',
          analyticsRef: 'djE.d2F4',
        },
        keepalive: true,
      },
    ]);
    finish();
    await waitFor(() => expect(session.getSnapshot().request).toBeUndefined());
  });
});
