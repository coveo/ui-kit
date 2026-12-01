import type {Product} from '@coveo/headless-react/ssr-commerce-next';
import {effectivePrice} from '@/utils/effective-price';

// The only image host that `next.config.mjs` allows for `next/image`.
const IMAGE_HOST = 'https://images.barca.group/';

export interface ProductSummary {
  name: string;
  price: number;
  image: string | null;
}

/**
 * The product page has no product lookup of its own, so the link carries what the page shows.
 */
export function productUrl(product: Product) {
  const params = new URLSearchParams();
  params.set('name', product.ec_name ?? product.ec_product_id ?? '');
  const price = effectivePrice(product);
  if (price != null) {
    params.set('price', String(price));
  }
  const image = product.ec_images?.[0];
  if (image) {
    params.set('image', image);
  }
  return `/products/${encodeURIComponent(product.ec_product_id ?? '')}?${params}`;
}

export function readProductSummary(
  searchParams: {[key: string]: string | string[] | undefined},
  productId: string
): ProductSummary {
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
  const image = first(searchParams.image);

  return {
    name: first(searchParams.name) || productId,
    price: Number(first(searchParams.price)),
    image: image?.startsWith(IMAGE_HOST) ? image : null,
  };
}
