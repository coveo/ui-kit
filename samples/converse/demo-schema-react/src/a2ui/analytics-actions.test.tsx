import {cleanup, fireEvent, screen, waitFor, within} from '@testing-library/react';
import type {PropsWithChildren} from 'react';
import {afterEach, describe, expect, it} from 'vitest';
import {renderProductCardCartActions} from '../cart/AddToCartControl/product-card-cart-actions.js';
import {CartProvider} from '../cart/CartProvider.js';
import {cartWith, createFakeCartStore, type FakeCartStore} from '../test/fake-cart-store.js';
import {mountSurface, type MountSurfaceConfig} from './mount-surface.harness.js';
import {ProductCardActionsContext} from './ProductCard/product-card-actions.js';
import {ExpiredConversationContext} from './surface-controls.js';

/**
 * The analytics actions each product and document layout sends, mounted through the real Converse
 * catalog: what the action carries, the component it comes from, and that a link still navigates.
 */

afterEach(() => cleanup());

const BOARD = {
  permanentid: 'board',
  analyticsRef: 'djE.Ym9hcmQ',
  ec_name: 'Surfboard',
  ec_price: 400,
  ec_promo_price: 350,
  ec_images: ['https://example.com/board.png'],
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

const RED_BOARD = {
  permanentid: 'red_board',
  analyticsRef: 'djE.cmVk',
  ec_name: 'Red surfboard',
  ec_price: 420,
  ec_images: ['https://example.com/red-board.png'],
  clickUri: 'https://example.com/red-board',
  additionalFields: {},
};

const MANUAL = {
  title: 'Owner manual',
  clickUri: 'https://example.com/manual.pdf',
  analyticsRef: 'djE.bWFudWFs',
};

function mount(config: MountSurfaceConfig, {store = createFakeCartStore(), expired = false} = {}) {
  function Wrapper({children}: PropsWithChildren) {
    return (
      <ExpiredConversationContext.Provider value={expired}>
        <CartProvider store={store}>
          <ProductCardActionsContext.Provider value={renderProductCardCartActions}>
            {children}
          </ProductCardActionsContext.Provider>
        </CartProvider>
      </ExpiredConversationContext.Provider>
    );
  }
  return mountSurface({...config, wrapper: Wrapper});
}

function mountList(products: unknown[], options?: {store?: FakeCartStore; expired?: boolean}) {
  return mount(
    {
      component: {component: 'ProductList', products: {'@path': '/state/root/products'}},
      dataModel: [{path: '/state/root/products', value: products}],
    },
    options
  );
}

function mountResearchCard(relatedDocuments: unknown[] = []) {
  return mount({
    component: {
      component: 'ProductResearchCard',
      product: {'@path': '/state/root/product'},
      summary: {'@path': '/state/root/summary'},
      bullets: {'@path': '/state/root/bullets'},
      relatedDocuments: {'@path': '/state/root/relatedDocuments'},
    },
    dataModel: [
      {path: '/state/root/product', value: BOARD},
      {path: '/state/root/summary', value: 'A board for every wave.'},
      {path: '/state/root/bullets', value: []},
      {path: '/state/root/relatedDocuments', value: relatedDocuments},
    ],
  });
}

describe('productClick', () => {
  it('is sent with the product, its position and its analyticsRef when its link opens', async () => {
    const surface = mountList([WAX, BOARD]);

    const opened = fireEvent.click(await screen.findByRole('link', {name: 'Surfboard'}));

    expect(opened).toBe(true);
    expect(surface.actions).toEqual([
      expect.objectContaining({
        name: 'productClick',
        sourceComponentId: 'root',
        context: {
          productId: 'board',
          name: 'Surfboard',
          price: 350,
          position: 2,
          analyticsRef: 'djE.Ym9hcmQ',
        },
      }),
    ]);
  });

  it('is sent at once, in the click handler, so a link that navigates has sent it', async () => {
    const surface = mountList([BOARD]);
    const link = await screen.findByRole('link', {name: 'Surfboard'});

    link.click();

    expect(surface.actions.map(({name}) => name)).toEqual(['productClick']);
  });

  it('is sent on a middle click, which opens the link in a new tab, and not on another button', async () => {
    const surface = mountList([BOARD]);
    const link = await screen.findByRole('link', {name: 'Surfboard'});

    fireEvent(link, new MouseEvent('auxclick', {bubbles: true, button: 2}));
    fireEvent(link, new MouseEvent('auxclick', {bubbles: true, button: 1}));

    expect(surface.actions.map(({name}) => name)).toEqual(['productClick']);
  });

  it('is sent when the link opens its context menu, which can open it in a new tab', async () => {
    const surface = mountList([BOARD]);

    const menuOpened = fireEvent.contextMenu(await screen.findByRole('link', {name: 'Surfboard'}));

    expect(menuOpened).toBe(true);
    expect(surface.actions.map(({name}) => name)).toEqual(['productClick']);
  });

  it('sends the analyticsRef as the producer wrote it, the empty placeholder included', async () => {
    const surface = mountList([{...BOARD, analyticsRef: ''}]);

    fireEvent.click(await screen.findByRole('link', {name: 'Surfboard'}));

    expect(surface.lastAction()?.context).toMatchObject({analyticsRef: ''});
  });

  it('sends a null price for a product without one', async () => {
    const {ec_price: _price, ec_promo_price: _promo, ...unpriced} = BOARD;
    const surface = mountList([unpriced]);

    fireEvent.click(await screen.findByRole('link', {name: 'Surfboard'}));

    expect(surface.lastAction()?.context).toMatchObject({price: null});
  });

  it("sends the promoted child's fields and analyticsRef", async () => {
    const surface = mountList([{...BOARD, children: [BOARD, RED_BOARD], totalNumberOfChildren: 2}]);

    fireEvent.click(await screen.findByRole('button', {name: /Red surfboard/}));
    fireEvent.click(screen.getByRole('link', {name: 'Red surfboard'}));

    expect(surface.lastAction()?.context).toEqual({
      productId: 'red_board',
      name: 'Red surfboard',
      price: 420,
      position: 1,
      analyticsRef: 'djE.cmVk',
    });
  });

  it("names the link of a product without a name by the product's id", async () => {
    const {ec_name: _name, ...unnamed} = BOARD;
    const surface = mountList([unnamed]);

    fireEvent.click(await screen.findByRole('link', {name: 'board'}));

    expect(surface.lastAction()?.context).toMatchObject({productId: 'board'});
  });

  it('gives a product without a web link no link to open', async () => {
    mountList([{...BOARD, clickUri: 'javascript:alert(1)'}]);

    await screen.findByText('Surfboard');
    expect(screen.queryByRole('link', {name: 'Surfboard'})).toBeNull();
  });

  it('is sent from each card of a ProductCarousel, counted from 1', async () => {
    const surface = mount({
      component: {
        component: 'ProductCarousel',
        heading: 'Boards',
        products: {'@path': '/state/root/products'},
      },
      dataModel: [{path: '/state/root/products', value: [BOARD, WAX]}],
    });

    fireEvent.click(await screen.findByRole('link', {name: 'Wax'}));

    expect(surface.lastAction()).toMatchObject({
      name: 'productClick',
      sourceComponentId: 'root',
      context: {productId: 'wax', name: 'Wax', price: 5, position: 2, analyticsRef: 'djE.d2F4'},
    });
  });

  it('is sent from the product of a ProductResearchCard, at position 1', async () => {
    const surface = mountResearchCard();

    fireEvent.click(await screen.findByRole('link', {name: 'Surfboard'}));

    expect(surface.lastAction()).toMatchObject({
      name: 'productClick',
      context: {productId: 'board', price: 350, position: 1, analyticsRef: 'djE.Ym9hcmQ'},
    });
  });

  it('is sent on its surface by the component that draws the product, not by its parent', async () => {
    const surface = mount({
      component: {component: 'LayoutStack', direction: 'column', children: ['results']},
      children: [
        {id: 'results', component: 'ProductList', products: {'@path': '/state/results/products'}},
      ],
      dataModel: [{path: '/state/results/products', value: [BOARD]}],
    });

    fireEvent.click(await screen.findByRole('link', {name: 'Surfboard'}));

    expect(surface.lastAction()).toMatchObject({
      name: 'productClick',
      surfaceId: 'test-surface',
      sourceComponentId: 'results',
    });
  });

  it('is sent by the ProductSummary of a bundle slot, not by the bundle', async () => {
    const surface = mount({
      component: {
        component: 'BundleDisplay',
        heading: 'Surf kit',
        tiers: [
          {
            label: 'Starter',
            description: 'The basics.',
            total: 355,
            slots: [
              {categoryLabel: 'Board', childId: 'starter_board'},
              {categoryLabel: 'Wax', childId: 'starter_wax'},
            ],
          },
        ],
      },
      children: [
        {id: 'starter_board', component: 'ProductSummary', categoryLabel: 'Board', product: BOARD},
        {id: 'starter_wax', component: 'ProductSummary', categoryLabel: 'Wax', product: WAX},
      ],
    });

    fireEvent.click(await screen.findByRole('link', {name: 'Wax'}));

    expect(surface.lastAction()).toMatchObject({
      name: 'productClick',
      surfaceId: 'test-surface',
      sourceComponentId: 'starter_wax',
      context: {productId: 'wax', position: 1, analyticsRef: 'djE.d2F4'},
    });
  });

  it('is not sent from an expired conversation, whose session is gone', async () => {
    const surface = mountList([BOARD], {expired: true});

    const opened = fireEvent.click(await screen.findByRole('link', {name: 'Surfboard'}));

    expect(opened).toBe(true);
    expect(surface.actions).toEqual([]);
  });
});

describe('updateCart', () => {
  it('is sent with the product, the change and its analyticsRef for each press', async () => {
    const store = createFakeCartStore();
    const surface = mountList([BOARD], {store});

    fireEvent.click(await screen.findByRole('button', {name: 'Add to cart, Surfboard'}));
    store.set({cart: cartWith({productId: 'board', quantity: 2})});
    fireEvent.click(await screen.findByRole('button', {name: /Remove one/}));

    expect(surface.actions).toEqual([
      expect.objectContaining({
        name: 'updateCart',
        sourceComponentId: 'root',
        context: {
          productId: 'board',
          name: 'Surfboard',
          price: 350,
          quantity: 1,
          operation: 'add',
          analyticsRef: 'djE.Ym9hcmQ',
        },
      }),
      expect.objectContaining({
        name: 'updateCart',
        context: expect.objectContaining({operation: 'remove', quantity: 1}),
      }),
    ]);
  });

  it('is not sent for a press dropped while the product is pending', async () => {
    const store = createFakeCartStore({pendingProductIds: new Set(['board'])});
    const surface = mountList([BOARD], {store});

    fireEvent.click(await screen.findByRole('button', {name: 'Add to cart, Surfboard'}));

    expect(store.add).not.toHaveBeenCalled();
    expect(surface.actions).toEqual([]);
  });

  it('is sent from a ProductCarousel, a ProductResearchCard and a ProductSummary', async () => {
    const carousel = mount({
      component: {
        component: 'ProductCarousel',
        heading: 'Boards',
        products: {'@path': '/state/root/products'},
      },
      dataModel: [{path: '/state/root/products', value: [BOARD]}],
    });
    fireEvent.click(await screen.findByRole('button', {name: 'Add to cart, Surfboard'}));
    expect(carousel.lastAction()).toMatchObject({
      name: 'updateCart',
      context: {productId: 'board', operation: 'add', analyticsRef: 'djE.Ym9hcmQ'},
    });
    cleanup();

    const card = mountResearchCard();
    fireEvent.click(await screen.findByRole('button', {name: 'Add to cart, Surfboard'}));
    expect(card.lastAction()).toMatchObject({
      name: 'updateCart',
      context: {productId: 'board', operation: 'add', analyticsRef: 'djE.Ym9hcmQ'},
    });
    cleanup();

    const summary = mount({
      component: {component: 'ProductSummary', categoryLabel: 'Wax', product: WAX},
    });
    fireEvent.click(await screen.findByRole('button', {name: 'Add to cart, Wax'}));
    expect(summary.lastAction()).toMatchObject({
      name: 'updateCart',
      context: {productId: 'wax', price: 5, operation: 'add', analyticsRef: 'djE.d2F4'},
    });
  });

  it('is not sent from a ComparisonTable, which declares no product action', async () => {
    const store = createFakeCartStore();
    const surface = mount(
      {
        component: {
          component: 'ComparisonTable',
          heading: 'Boards',
          summary: 'Two boards.',
          products: [{productId: 'board', name: 'Surfboard', price: 350}],
          attributes: [],
        },
      },
      {store}
    );

    fireEvent.click(await screen.findByRole('button', {name: 'Add to cart, Surfboard'}));

    expect(store.add).toHaveBeenCalled();
    expect(surface.actions).toEqual([]);
  });
});

describe('documentClick', () => {
  it("is sent with a ProductResearchCard document's title, URL and analyticsRef", async () => {
    const surface = mountResearchCard([MANUAL, {title: 'Care guide', analyticsRef: 'djE.Y2FyZQ'}]);

    const opened = fireEvent.click(await screen.findByRole('link', {name: 'Owner manual'}));

    expect(opened).toBe(true);
    expect(surface.actions).toEqual([
      expect.objectContaining({
        name: 'documentClick',
        sourceComponentId: 'root',
        context: {
          title: 'Owner manual',
          url: 'https://example.com/manual.pdf',
          analyticsRef: 'djE.bWFudWFs',
        },
      }),
    ]);
  });

  it('is not sent for a document drawn as plain text, which has no link to open', async () => {
    mountResearchCard([{title: 'Care guide', analyticsRef: 'djE.Y2FyZQ'}]);

    expect(await screen.findByText('Care guide')).toBeDefined();
    expect(screen.queryByRole('link', {name: 'Care guide'})).toBeNull();
  });

  it("is sent with a ComparisonTable document's title, URL and analyticsRef", async () => {
    const surface = mount({
      component: {
        component: 'ComparisonTable',
        heading: 'Boards',
        summary: 'Two boards.',
        products: [
          {productId: 'board', name: 'Surfboard', relatedDocuments: [MANUAL]},
          {productId: 'wax', name: 'Wax'},
        ],
        attributes: [],
      },
    });

    const row = (await screen.findByRole('rowheader', {name: 'Additional information'})).closest(
      '[role="row"]'
    ) as HTMLElement;
    fireEvent(
      within(row).getByRole('link', {name: 'Owner manual'}),
      new MouseEvent('auxclick', {bubbles: true, button: 1})
    );

    await waitFor(() =>
      expect(surface.actions).toEqual([
        expect.objectContaining({
          name: 'documentClick',
          sourceComponentId: 'root',
          context: {
            title: 'Owner manual',
            url: 'https://example.com/manual.pdf',
            analyticsRef: 'djE.bWFudWFs',
          },
        }),
      ])
    );
  });
});
