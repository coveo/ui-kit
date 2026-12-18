import {createContext, type ReactNode} from 'react';
import type {CartChange} from '../analytics-actions.js';

/** The product a card shows, as handed to its actions. */
export interface ProductCardProduct {
  productId: string;
  name: string;
  price: number | undefined;
  imageUrl?: string;
  clickUri?: string;
  /**
   * Records a change the shopper makes to the cart from this product, with the component's
   * `updateCart`. Absent when the component declares no `updateCart`.
   */
  onCartChange?: (change: CartChange) => void;
}

/**
 * Renders extra actions at the bottom of every product card, such as an add-to-cart button. A
 * sample that has no use for them provides nothing, and the cards render none. Returning `null` or
 * `undefined` for a product leaves its card without an actions row.
 */
export const ProductCardActionsContext = createContext<
  ((product: ProductCardProduct) => ReactNode) | null
>(null);
