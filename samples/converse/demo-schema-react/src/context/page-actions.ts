import type {SessionShellAction} from '@coveo/converse-schema';
import type {CartChange} from '../a2ui/analytics-actions.js';
import type {PurchaseResult} from '../cart/cart-api.js';
import {useSession} from './session.js';

/** A product as one of the sample's own pages shows it. */
export interface PageProduct {
  productId: string;
  name?: string;
  /** The price shown to the shopper, `undefined` when the product has none. */
  price?: number;
}

/**
 * The page actions of the sample's own pages: `productView` on the product page, `updateCart` from
 * the cart and the product page, and `purchase` once an order is placed. Each is typed with the
 * schema's `SessionShellAction` and sent with `session.dispatchAction`, which accepts the page
 * actions `@coveo/converse` derives from the same contracts, so a page action that the schema or
 * `@coveo/converse` no longer accepts fails the sample's typecheck. They carry no `analyticsRef`:
 * the event a page action logs is not joined to a turn. An expired conversation sends them too,
 * with its keys: a page action reads nothing from the session (`@coveo/converse` ADR-022).
 */
export function usePageActions() {
  const session = useSession();
  const send = (action: SessionShellAction) => {
    void session.dispatchAction(action);
  };

  return {
    productView({productId, name, price}: PageProduct) {
      send({event: {name: 'productView', context: {productId, name, price: price ?? null}}});
    },
    updateCart({productId, name, price}: PageProduct, {operation, quantity}: CartChange) {
      send({
        event: {
          name: 'updateCart',
          context: {productId, name, price: price ?? null, quantity, operation},
        },
      });
    },
    /** Send it once per order. */
    purchase({products, transaction}: PurchaseResult) {
      send({
        event: {
          name: 'purchase',
          context: {
            products: products.map(({product, quantity}) => ({
              productId: product.productId,
              name: product.name,
              price: product.price,
              quantity,
            })),
            transaction: {id: transaction.id, revenue: transaction.revenue},
          },
        },
      });
    },
  };
}
