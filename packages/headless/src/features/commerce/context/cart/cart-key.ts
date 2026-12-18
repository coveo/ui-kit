import type {CartItem} from '../../../../controllers/commerce/context/cart/headless-cart.js';

export type CartKey = string;

export function createCartKey(item: CartItem): CartKey {
  return `${item.productId},${item.name},${item.price}`;
}
