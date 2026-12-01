import type {Product} from '@coveo/headless-react/ssr-commerce-next';
import {useNavigate} from 'react-router';
import {useProductList} from '@/lib/commerce-engine';
import {getProductUrl} from '@/utils/product-url';
import AddToCartButton from './add-to-cart-button';

export default function ProductList() {
  const {state, methods} = useProductList();
  const navigate = useNavigate();

  const onProductClick = (product: Product) => {
    methods?.interactiveProduct({options: {product}}).select();
    navigate(getProductUrl(product));
  };

  return (
    <ul aria-label="Product List">
      {state.products.map((product) => (
        <li key={product.ec_product_id}>
          <button type="button" disabled={!methods} onClick={() => onProductClick(product)}>
            {product.ec_name}
          </button>
          {product.ec_product_id && product.ec_name && product.ec_price !== null && (
            <AddToCartButton
              productId={product.ec_product_id}
              name={product.ec_name}
              price={product.ec_price}
              // A cart event sent from a search or listing page needs a click event as well: see
              // https://docs.coveo.com/en/o1n93466/coveo-for-commerce/capture-cart-events#send-an-additional-click-event
              onSubmit={() => methods?.interactiveProduct({options: {product}}).select()}
            />
          )}
        </li>
      ))}
    </ul>
  );
}
