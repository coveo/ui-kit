import {fireEvent, render, screen, within} from '@testing-library/react';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import {CartProvider} from '../../cart/CartProvider.js';
import {
  ProductPagesContext,
  type LinkedProduct,
  type ProductPages,
} from '../../a2ui/product-link.js';
import {createFakeCartStore} from '../../test/fake-cart-store.js';
import {ProductPage} from './ProductPage.js';

const pageActions = vi.hoisted(() => ({
  productView: vi.fn(),
  updateCart: vi.fn(),
  purchase: vi.fn(),
}));

vi.mock('../../context/page-actions.js', () => ({usePageActions: () => pageActions}));

const BOARD = {
  productId: 'board',
  name: 'Surfboard',
  brand: 'Wavecraft',
  price: 350,
  imageUrl: 'https://example.com/board.png',
  description: 'A board for every wave.',
  clickUri: 'https://example.com/board',
};

beforeEach(() => {
  vi.clearAllMocks();
});

function renderPage(options: {product?: LinkedProduct} = {}) {
  const product = 'product' in options ? options.product : BOARD;
  const onShowConversation = vi.fn();
  const store = createFakeCartStore();
  const pages = {
    href: (productId: string) => `/?product=${productId}`,
    keep: vi.fn<ProductPages['keep']>(),
    open: vi.fn<ProductPages['open']>(),
  };
  const page = (id: number, shown = product) => (
    <ProductPagesContext.Provider value={pages}>
      <CartProvider store={store}>
        <ProductPage
          visit={{id, productId: 'board'}}
          product={shown}
          conversationHref="http://localhost:3000/"
          onShowConversation={onShowConversation}
        />
      </CartProvider>
    </ProductPagesContext.Provider>
  );
  const view = render(page(1));
  return {store, pages, onShowConversation, rerender: (id: number) => view.rerender(page(id))};
}

describe('ProductPage', () => {
  it('shows the product as its link showed it, and takes the focus on its heading', () => {
    renderPage();

    const heading = screen.getByRole('heading', {level: 1, name: 'Surfboard'});
    expect(document.activeElement).toBe(heading);
    expect(screen.getByText('Wavecraft')).toBeDefined();
    expect(screen.getByText('$350.00')).toBeDefined();
    expect(screen.getByText('A board for every wave.')).toBeDefined();
    expect(screen.getByRole('img', {name: 'Surfboard'}).getAttribute('src')).toBe(
      'https://example.com/board.png'
    );
    expect(screen.queryByRole('link', {name: 'View on the store'})).toBeNull();
  });

  it("shows the product's category, badges, rating, promotion and availability", () => {
    renderPage({
      product: {
        ...BOARD,
        price: 300,
        originalPrice: 350,
        rating: 4.44,
        inStock: false,
        category: ['Water Sports', 'Surfing', 'Boards'],
        badges: [{placementId: 'top', badges: [{text: 'Bestseller!'}]}],
      },
    });

    expect(screen.getByText('Water Sports › Surfing › Boards')).toBeDefined();
    expect(screen.getByText('Bestseller!')).toBeDefined();
    expect(screen.getByRole('img', {name: 'Rated 4.4 out of 5'}).textContent).toBe('★ 4.4 / 5');
    expect(screen.getByText('$300.00')).toBeDefined();
    expect(screen.getByText('Regular price:').parentElement?.textContent).toBe(
      'Regular price: $350.00'
    );
    expect(screen.getByText('Out of stock')).toBeDefined();
  });

  it('links the products of its group to their pages, marks the shown one, and opens another with the group', () => {
    const black = {...BOARD, productId: 'board', color: 'Black'};
    const red = {...BOARD, productId: 'board-red', color: 'Red', imageUrl: undefined};
    const {pages} = renderPage({
      product: {...black, variants: [black, red], variantCount: 4},
    });

    const group = screen.getByRole('list', {name: 'Color: Black'});
    const shown = within(group).getByRole('link', {name: 'Black'});
    const other = within(group).getByRole('link', {name: 'Red'});
    fireEvent.click(other);

    expect(shown.getAttribute('aria-current')).toBe('page');
    expect(shown.getAttribute('href')).toBe('/?product=board');
    expect(other.getAttribute('aria-current')).toBeNull();
    expect(other.getAttribute('href')).toBe('/?product=board-red');
    expect(screen.getByText('+2 more')).toBeDefined();
    expect(pages.open).toHaveBeenCalledWith({...red, variants: [black, red], variantCount: 4});
    expect(pageActions.productView.mock.calls).toEqual([
      [{...black, variants: [black, red], variantCount: 4}],
    ]);
  });

  it('names a variant by its color when its image fails to load', () => {
    const red = {...BOARD, productId: 'board-red', color: 'Red'};
    renderPage({product: {...BOARD, color: 'Black', variants: [BOARD, red]}});
    const link = screen.getByRole('link', {name: 'Red'});

    fireEvent.error(within(link).getByRole('img', {name: 'Red'}));

    expect(within(link).queryByRole('img')).toBeNull();
    expect(link.textContent).toBe('Red');
  });

  it('shows the color of a product alone in its group, without links', () => {
    renderPage({product: {...BOARD, color: 'Blue', variants: [BOARD], variantCount: 1}});

    expect(screen.getByText('Color: Blue')).toBeDefined();
    expect(screen.queryByRole('list', {name: 'Color: Blue'})).toBeNull();
  });

  it('shows how many more products a group holds when it returns only the shown one', () => {
    renderPage({product: {...BOARD, color: 'Blue', variants: [BOARD], variantCount: 5}});

    const list = screen.getByRole('list', {name: 'Color: Blue'});
    expect(within(list).getAllByRole('link')).toHaveLength(1);
    expect(screen.getByText('+4 more')).toBeDefined();
  });

  it('sends productView once per visit, with the product as shown', () => {
    const {rerender} = renderPage();
    rerender(1);

    expect(pageActions.productView.mock.calls).toEqual([[BOARD]]);

    rerender(2);

    expect(pageActions.productView.mock.calls).toEqual([[BOARD], [BOARD]]);
  });

  it('sends updateCart with each change its add-to-cart control sends to the cart', () => {
    const {store} = renderPage();

    fireEvent.click(screen.getByRole('button', {name: 'Add to cart, Surfboard'}));

    expect(store.add).toHaveBeenCalledWith(
      {
        productId: 'board',
        name: 'Surfboard',
        imageUrl: 'https://example.com/board.png',
        clickUri: 'https://example.com/board',
        unitPrice: 350,
      },
      1
    );
    expect(pageActions.updateCart).toHaveBeenCalledWith(BOARD, {operation: 'add', quantity: 1});
  });

  it('names a product without a name by its id', () => {
    renderPage({product: {...BOARD, name: undefined}});

    expect(screen.getByRole('heading', {level: 1, name: 'board'})).toBeDefined();
  });

  it('says a product it has never seen is not found, and sends nothing', () => {
    renderPage({product: undefined});

    expect(screen.getByRole('heading', {level: 1, name: 'Product not found'})).toBeDefined();
    expect(pageActions.productView).not.toHaveBeenCalled();
  });

  it('goes back to the conversation in place on a click, and leaves a modified click to the browser', () => {
    const {onShowConversation} = renderPage();
    const back = screen.getByRole('link', {name: '← Back to the conversation'});

    const modifiedNavigates = fireEvent.click(back, {metaKey: true});
    const navigates = fireEvent.click(back);

    expect(back.getAttribute('href')).toBe('http://localhost:3000/');
    expect(modifiedNavigates).toBe(true);
    expect(navigates).toBe(false);
    expect(onShowConversation).toHaveBeenCalledTimes(1);
  });
});
