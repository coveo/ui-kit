import type {Product} from '@coveo/headless-react/ssr-commerce-next';

// The price the shopper pays: the promotional price when it is lower than the base price.
export function effectivePrice({
  ec_price: price,
  ec_promo_price: promoPrice,
}: Pick<Product, 'ec_price' | 'ec_promo_price'>) {
  if (price != null && promoPrice != null && promoPrice < price) {
    return promoPrice;
  }
  return price ?? promoPrice;
}
