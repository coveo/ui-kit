import type {Product} from '@coveo/converse-schema';

export interface DisplayedPrice {
  /** The price the shopper pays. */
  price?: number;
  /** The regular price, set only when the promotional price is lower. */
  originalPrice?: number;
}

/** The renderer stream is not validated, and the Commerce API sends a missing price as `null`. */
type PriceFields = {[Field in 'ec_price' | 'ec_promo_price']?: Product[Field] | null};

const asPrice = (value: unknown) =>
  typeof value === 'number' && Number.isFinite(value) ? value : undefined;

/**
 * Resolve the price to display: the promotional price when it is lower than the regular price,
 * otherwise the regular price, or whichever of the two the product has.
 */
export function resolveDisplayedPrice(product: PriceFields): DisplayedPrice {
  const price = asPrice(product.ec_price);
  const promoPrice = asPrice(product.ec_promo_price);
  if (promoPrice === undefined) {
    return {price};
  }
  if (price === undefined) {
    return {price: promoPrice};
  }
  return promoPrice < price ? {price: promoPrice, originalPrice: price} : {price};
}

/** The price props of an `A2UIProductCard` for `product`. */
export function displayedPriceProps(product: PriceFields) {
  const {price, originalPrice} = resolveDisplayedPrice(product);
  return {ec_price: price, originalPrice};
}
