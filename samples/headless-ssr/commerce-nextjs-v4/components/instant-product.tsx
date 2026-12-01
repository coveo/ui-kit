import type {Product} from '@coveo/headless-react/ssr-commerce-next';
import Image from 'next/image';
import {useRouter} from 'next/navigation';
import {useCommerceContext, useInstantProducts} from '@/lib/commerce-engine';
import {effectivePrice} from '@/utils/effective-price';
import {formatCurrency} from '@/utils/format-currency';
import {productUrl} from '@/utils/product-url';

/**
 * Compact preview of the products that best match the current query, shown in
 * the search box dropdown. Clicking a product logs a product-click event and
 * opens the product page of the sample.
 */
export default function InstantProducts() {
  const {state, methods} = useInstantProducts();
  const {state: contextState} = useCommerceContext();
  const router = useRouter();

  const clickProduct = (product: Product) => {
    methods?.interactiveProduct({options: {product}}).select();
    router.push(productUrl(product));
  };

  return (
    <ul className="InstantProducts">
      {state.products.map((product) => {
        const image = product.ec_images?.[0];
        const price = effectivePrice(product);
        return (
          <li key={product.ec_product_id} className="InstantProduct">
            <button
              type="button"
              className="InstantProductLink"
              onClick={() => clickProduct(product)}
            >
              {image ? (
                <Image
                  className="InstantProductImage"
                  src={image}
                  alt={product.ec_name ?? ''}
                  width={48}
                  height={48}
                />
              ) : (
                <span
                  className="InstantProductImage InstantProductImagePlaceholder"
                  aria-hidden="true"
                />
              )}
              <span className="InstantProductInfo">
                <span className="InstantProductName">{product.ec_name}</span>
                {price != null && (
                  <span className="InstantProductPrice">
                    {formatCurrency(price, contextState.language, contextState.currency)}
                  </span>
                )}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
