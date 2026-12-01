'use client';

import {ResultType} from '@coveo/headless-react/ssr-commerce-next';
import {useCart, useCommerceContext, useProductList} from '@/lib/commerce-engine';
import {addToCart} from '@/utils/cart';
import ProductButtonWithImage from './product-button-with-image';
import ProductPrice from './product-price';
import ProductVariants from './product-variants';
import SpotlightContentCard from './spotlight-content-card';

export default function ProductList() {
  const {state, methods} = useProductList();
  const {state: cartState, methods: cartMethods} = useCart();
  const {state: contextState} = useCommerceContext();

  // The engine definition sets `enableResults`, so the API returns items under
  // `results`, which may also contain spotlight content.
  const items = state.results;

  return (
    <ul aria-label="Product List" className="ProductList">
      {items.map((item) => {
        if (item.resultType === ResultType.SPOTLIGHT) {
          return (
            <li key={item.id} className="ProductCard">
              <SpotlightContentCard methods={methods} spotlightContent={item} />
            </li>
          );
        }

        const quantityInCart =
          cartState.items.find((cartItem) => cartItem.productId === item.ec_product_id)?.quantity ??
          0;

        return (
          <li key={item.ec_product_id} className="ProductCard">
            <ProductButtonWithImage methods={methods} product={item} />
            <ProductPrice
              product={item}
              language={contextState.language}
              currency={contextState.currency}
            />
            {item.ec_description && <p className="ProductDescription">{item.ec_description}</p>}
            <ProductVariants methods={methods} product={item} />
            <button
              type="button"
              className="AddToCart"
              disabled={!cartMethods}
              onClick={() => cartMethods && addToCart(cartMethods, cartState, item, methods)}
            >
              Add to cart{quantityInCart > 0 ? ` (${quantityInCart})` : ''}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
