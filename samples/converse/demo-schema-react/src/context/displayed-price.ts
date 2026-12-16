import type {Product} from '@coveo/converse-schema';

export interface DisplayedPrice {
  /** The price the shopper pays. */
  price?: number;
  /** The regular price, set only when the promotional price is lower. */
  originalPrice?: number;
}

/**
 * Resolve the price to display: the promotional price when it is lower than the regular price,
 * otherwise the regular price, or whichever of the two the product has.
 */
export function resolveDisplayedPrice({
  ec_price: price,
  ec_promo_price: promoPrice,
}: Pick<Product, 'ec_price' | 'ec_promo_price'>): DisplayedPrice {
  if (promoPrice === undefined) {
    return {price};
  }
  if (price === undefined) {
    return {price: promoPrice};
  }
  return promoPrice < price ? {price: promoPrice, originalPrice: price} : {price};
}
