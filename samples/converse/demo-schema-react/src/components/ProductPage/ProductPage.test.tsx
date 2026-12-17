import {fireEvent, render, screen} from '@testing-library/react';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import {CartProvider} from '../../cart/CartProvider.js';
import type {LinkedProduct} from '../../a2ui/product-link.js';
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
  const page = (id: number, shown = product) => (
    <CartProvider store={store}>
      <ProductPage
        visit={{id, productId: 'board'}}
        product={shown}
        conversationHref="http://localhost:3000/"
        onShowConversation={onShowConversation}
      />
    </CartProvider>
  );
  const view = render(page(1));
  return {store, onShowConversation, rerender: (id: number) => view.rerender(page(id))};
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
    const webLink = screen.getByRole('link', {name: 'View on the store'});
    expect(webLink.getAttribute('href')).toBe('https://example.com/board');
    expect(webLink.getAttribute('target')).toBe('_blank');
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

  it('names a product without a name by its id, and gives one without a web page no link to it', () => {
    renderPage({product: {...BOARD, name: undefined, clickUri: 'javascript:alert(1)'}});

    expect(screen.getByRole('heading', {level: 1, name: 'board'})).toBeDefined();
    expect(screen.queryByRole('link', {name: 'View on the store'})).toBeNull();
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
