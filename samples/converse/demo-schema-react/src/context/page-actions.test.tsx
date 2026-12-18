import {renderHook} from '@testing-library/react';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import type {PurchaseResult} from '../cart/cart-api.js';
import {cartWith} from '../test/fake-cart-store.js';
import {usePageActions} from './page-actions.js';

const session = vi.hoisted(() => ({
  dispatchAction: vi.fn(async () => {}),
}));

vi.mock('./session.js', () => ({
  useSession: () => session,
}));

beforeEach(() => {
  session.dispatchAction.mockClear();
});

const ORDER: PurchaseResult = {
  currency: 'USD',
  products: [
    {product: {productId: 'kayak', name: 'Kayak', price: 500}, quantity: 2},
    {product: {productId: 'paddle', name: 'Paddle', price: 45.5}, quantity: 1},
  ],
  transaction: {id: 'order-42', revenue: 1045.5},
  purchasedAt: '2026-11-11T00:00:00.000Z',
  cart: cartWith({productId: 'kayak', quantity: 2}),
};

function pageActions() {
  return renderHook(() => usePageActions()).result.current;
}

describe('usePageActions', () => {
  it('sends productView with the product as shown, and a null price without one', () => {
    const {productView} = pageActions();

    productView({productId: 'kayak', name: 'Kayak', price: 500});
    productView({productId: 'paddle'});

    expect(session.dispatchAction.mock.calls).toEqual([
      [{event: {name: 'productView', context: {productId: 'kayak', name: 'Kayak', price: 500}}}],
      [{event: {name: 'productView', context: {productId: 'paddle', price: null}}}],
    ]);
  });

  it('sends updateCart with the product and the change, and no analyticsRef', () => {
    pageActions().updateCart(
      {productId: 'kayak', name: 'Kayak', price: 500},
      {operation: 'remove', quantity: 2}
    );

    expect(session.dispatchAction).toHaveBeenCalledWith({
      event: {
        name: 'updateCart',
        context: {productId: 'kayak', name: 'Kayak', price: 500, quantity: 2, operation: 'remove'},
      },
    });
  });

  it("sends purchase with the order's products and transaction", () => {
    pageActions().purchase(ORDER);

    expect(session.dispatchAction).toHaveBeenCalledWith({
      event: {
        name: 'purchase',
        context: {
          products: [
            {productId: 'kayak', name: 'Kayak', price: 500, quantity: 2},
            {productId: 'paddle', name: 'Paddle', price: 45.5, quantity: 1},
          ],
          transaction: {id: 'order-42', revenue: 1045.5},
        },
      },
    });
  });
});
