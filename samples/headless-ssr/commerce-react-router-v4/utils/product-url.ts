import type {Product} from '@coveo/headless-react/ssr-commerce-next';

/**
 * Returns the URL of the product page. It carries the name and the price of the product, which the
 * simulated catalog (`external-services/external-catalog-service.ts`) reads.
 */
export function getProductUrl(product: Product) {
  const searchParams = new URLSearchParams({
    name: product.ec_name ?? '',
    price: String(product.ec_price ?? 0),
  });
  return `/products/${encodeURIComponent(product.ec_product_id ?? '')}?${searchParams}`;
}
