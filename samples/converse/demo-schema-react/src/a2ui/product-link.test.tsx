import {cleanup, fireEvent, screen, waitFor} from '@testing-library/react';
import type {PropsWithChildren} from 'react';
import {afterEach, describe, expect, it, vi} from 'vitest';
import {renderProductCardCartActions} from '../cart/AddToCartControl/product-card-cart-actions.js';
import {CartProvider} from '../cart/CartProvider.js';
import {createFakeCartStore} from '../test/fake-cart-store.js';
import {PRICE_CASES} from '../test/price-cases.js';
import {mountSurface, type MountSurfaceConfig} from './mount-surface.harness.js';
import {ProductCardActionsContext} from './ProductCard/product-card-actions.js';
import {linkedProduct, ProductPagesContext, type ProductPages} from './product-link.js';

/**
 * The product links of the product layouts when the app has product pages: each opens the
 * product's page in the app, with the product as the layout shows it, and still sends
 * `productClick`.
 */

afterEach(() => cleanup());

const BOARD = {
  permanentid: 'board',
  analyticsRef: 'djE.Ym9hcmQ',
  ec_name: 'Surfboard',
  ec_brand: 'Wavecraft',
  ec_description: 'A board for every wave.',
  ec_price: 400,
  ec_promo_price: 350,
  ec_images: ['https://example.com/board.png', 'https://example.com/board-back.png'],
  clickUri: 'https://example.com/board',
  additionalFields: {},
};

const SHOWN_BOARD = {
  productId: 'board',
  name: 'Surfboard',
  brand: 'Wavecraft',
  price: 350,
  originalPrice: 400,
  imageUrl: 'https://example.com/board.png',
  description: 'A board for every wave.',
  clickUri: 'https://example.com/board',
};

function fakePages() {
  return {
    href: (productId: string) => `/?product=${productId}`,
    keep: vi.fn<ProductPages['keep']>(),
    open: vi.fn<ProductPages['open']>(),
  };
}

function mount(config: MountSurfaceConfig, pages = fakePages()) {
  function Wrapper({children}: PropsWithChildren) {
    return (
      <ProductPagesContext.Provider value={pages}>
        <CartProvider store={createFakeCartStore()}>
          <ProductCardActionsContext.Provider value={renderProductCardCartActions}>
            {children}
          </ProductCardActionsContext.Provider>
        </CartProvider>
      </ProductPagesContext.Provider>
    );
  }
  return {pages, ...mountSurface({...config, wrapper: Wrapper})};
}

function mountList(products: unknown[]) {
  return mount({
    component: {component: 'ProductList', products: {'@path': '/state/root/products'}},
    dataModel: [{path: '/state/root/products', value: products}],
  });
}

describe('a product link, with product pages', () => {
  it("opens the product's page in place, with the product as shown, after sending productClick", async () => {
    const {pages, actions} = mountList([BOARD]);
    const link = await screen.findByRole('link', {name: 'Surfboard'});

    const navigates = fireEvent.click(link);

    expect(link.getAttribute('href')).toBe('/?product=board');
    expect(link.getAttribute('target')).toBeNull();
    expect(navigates).toBe(false);
    expect(pages.open).toHaveBeenCalledWith(SHOWN_BOARD);
    expect(actions).toEqual([
      expect.objectContaining({
        name: 'productClick',
        context: expect.objectContaining({position: 1}),
      }),
    ]);
  });

  it('leaves a middle click, a modified click and the context menu to the browser, keeping the product for the new tab', async () => {
    const {pages, actions} = mountList([BOARD]);
    const link = await screen.findByRole('link', {name: 'Surfboard'});

    // The harness sends one action at a time: each gesture waits for the previous one's.
    fireEvent(link, new MouseEvent('auxclick', {bubbles: true, button: 1}));
    await waitFor(() => expect(actions).toHaveLength(1));
    const modifiedNavigates = fireEvent.click(link, {ctrlKey: true});
    await waitFor(() => expect(actions).toHaveLength(2));
    fireEvent.contextMenu(link);
    await waitFor(() => expect(actions).toHaveLength(3));

    expect(modifiedNavigates).toBe(true);
    expect(pages.open).not.toHaveBeenCalled();
    expect(pages.keep.mock.calls).toEqual([[SHOWN_BOARD], [SHOWN_BOARD], [SHOWN_BOARD]]);
    expect(actions.map(({name}) => name)).toEqual(['productClick', 'productClick', 'productClick']);
  });

  it('links a product without a web page to its page in the app', async () => {
    mountList([{...BOARD, clickUri: 'javascript:alert(1)'}]);

    const link = await screen.findByRole('link', {name: 'Surfboard'});

    expect(link.getAttribute('href')).toBe('/?product=board');
  });

  it('opens the page from a ProductCarousel, a ProductResearchCard and a ProductSummary', async () => {
    const carousel = mount({
      component: {component: 'ProductCarousel', heading: 'Boards', products: {'@path': '/p'}},
      dataModel: [{path: '/p', value: [BOARD]}],
    });
    fireEvent.click(await screen.findByRole('link', {name: 'Surfboard'}));
    cleanup();
    const researchCard = mount({
      component: {
        component: 'ProductResearchCard',
        product: {'@path': '/state/root/product'},
        summary: {'@path': '/state/root/summary'},
        bullets: {'@path': '/state/root/bullets'},
        relatedDocuments: {'@path': '/state/root/relatedDocuments'},
      },
      dataModel: [
        {
          path: '/state/root',
          value: {product: BOARD, summary: 'Light.', bullets: [], relatedDocuments: []},
        },
      ],
    });
    fireEvent.click(await screen.findByRole('link', {name: 'Surfboard'}));
    cleanup();
    const summary = mount({
      component: {
        component: 'ProductSummary',
        categoryLabel: {'@path': '/state/root/categoryLabel'},
        product: {'@path': '/state/root/product'},
      },
      dataModel: [{path: '/state/root', value: {categoryLabel: 'Board', product: BOARD}}],
    });
    fireEvent.click(await screen.findByRole('link', {name: 'Surfboard'}));

    for (const {pages, actions} of [carousel, researchCard, summary]) {
      expect(pages.open).toHaveBeenCalledWith(SHOWN_BOARD);
      expect(actions.map(({name}) => name)).toEqual(['productClick']);
    }
  });
});

describe('linkedProduct', () => {
  const WETSUIT = {
    permanentid: 'wetsuit-black',
    analyticsRef: 'djE.d2V0c3VpdA',
    ec_name: 'Wetsuit',
    ec_price: 200,
    ec_rating: 4.4,
    ec_in_stock: true,
    ec_color: 'Black',
    ec_category: ['Water Sports', 'Water Sports|Surfing', 'Water Sports|Surfing|Wetsuits'],
    ec_images: ['https://example.com/black.png'],
    badgePlacements: [{placementId: 'top', badges: [{text: 'New'}]}],
    additionalFields: {},
  };

  it("keeps the product's rating, availability, deepest category, color and badges", () => {
    expect(linkedProduct(WETSUIT)).toEqual({
      productId: 'wetsuit-black',
      name: 'Wetsuit',
      price: 200,
      imageUrl: 'https://example.com/black.png',
      rating: 4.4,
      inStock: true,
      category: ['Water Sports', 'Surfing', 'Wetsuits'],
      color: 'Black',
      badges: [{placementId: 'top', badges: [{text: 'New'}]}],
    });
  });

  it('keeps the products of its group with the price each shows, and how many the group holds', () => {
    const red = {
      ...WETSUIT,
      permanentid: 'wetsuit-red',
      ec_color: 'Red',
      ec_promo_price: 180,
      ec_images: ['https://example.com/red.png'],
    };

    const linked = linkedProduct({...WETSUIT, children: [WETSUIT, red], totalNumberOfChildren: 5});

    expect(linked.variants).toEqual([
      linkedProduct(WETSUIT),
      expect.objectContaining({
        productId: 'wetsuit-red',
        color: 'Red',
        price: 180,
        originalPrice: 200,
      }),
    ]);
    expect(linked.variantCount).toBe(5);
  });

  describe.each(PRICE_CASES)('with $case', ({prices, price, originalPrice}) => {
    const priced = {...WETSUIT, ec_price: undefined, ...prices} as typeof WETSUIT;

    it('keeps the price the product shows', () => {
      expect(linkedProduct(priced)).toMatchObject({price, originalPrice});
    });

    it('keeps the price a variant shows', () => {
      const linked = linkedProduct({...WETSUIT, children: [priced]});

      expect(linked.variants?.[0]).toMatchObject({price, originalPrice});
    });
  });

  it('sets every field, undefined when the product has none, so that keeping it replaces what was kept', () => {
    const linked = linkedProduct({
      permanentid: 'leash',
      analyticsRef: 'djE.bGVhc2g',
      ec_name: 'Leash',
      additionalFields: {},
    });

    expect(Object.keys(linked).sort()).toEqual(
      [
        'badges',
        'brand',
        'category',
        'clickUri',
        'color',
        'description',
        'imageUrl',
        'inStock',
        'name',
        'originalPrice',
        'price',
        'productId',
        'rating',
        'variantCount',
        'variants',
      ].sort()
    );
  });
});
