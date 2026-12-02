import type {Product} from '@coveo/headless-react/ssr-commerce-next';
import {useNavigate} from 'react-router';
import {useInstantProducts} from '@/lib/commerce-engine';
import {getProductUrl} from '@/utils/product-url';
import AddToCartButton from './add-to-cart-button';

export default function InstantProducts() {
  const navigate = useNavigate();

  const {state, methods} = useInstantProducts();

  const clickProduct = (product: Product) => {
    methods?.interactiveProduct({options: {product}}).select();
    navigate(getProductUrl(product));
  };

  return (
    <ul>
      Instant Products :
      {state.products.map((product) => (
        <li key={product.ec_product_id}>
          <button type="button" onClick={() => clickProduct(product)}>
            {product.ec_name} ({product.ec_product_id})
          </button>
          {product.ec_product_id && product.ec_price !== null && product.ec_name && (
            <AddToCartButton
              productId={product.ec_product_id}
              price={product.ec_price}
              name={product.ec_name}
              onSubmit={() => methods?.interactiveProduct({options: {product}}).select()}
            />
          )}
        </li>
      ))}
    </ul>
  );
}
