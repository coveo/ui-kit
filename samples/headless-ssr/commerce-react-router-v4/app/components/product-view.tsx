import {useEffect} from 'react';
import type {ExternalCatalogItem} from '@/external-services/external-catalog-service';
import {useCart, useCommerceContext, useProductView} from '@/lib/commerce-engine';
import {formatCurrency} from '@/utils/format-utils';
import AddToCartButton from './add-to-cart-button';
import RemoveFromCartButton from './remove-from-cart-button';

export default function ProductView({catalogItem}: {catalogItem: ExternalCatalogItem}) {
  const {methods} = useProductView();
  const {state: cartState} = useCart();
  const {
    state: {language, currency},
  } = useCommerceContext();

  const {productName: name, pricePerUnit: price, uniqueId: productId} = catalogItem;
  const cartItem = cartState.items.find((item) => item.productId === productId);

  // Sends the product view event once the page is hydrated.
  useEffect(() => {
    methods?.view({name, price, productId});
  }, [methods, name, price, productId]);

  return (
    <>
      <h2>{name}</h2>
      <p>Price: {formatCurrency(price, language, currency)}</p>
      <AddToCartButton productId={productId} price={price} name={name} />
      {cartItem && (
        <>
          <RemoveFromCartButton productId={productId} price={price} name={name} />
          <p>In cart: {cartItem.quantity}</p>
          <p>
            Total cost: {formatCurrency(cartItem.price * cartItem.quantity, language, currency)}
          </p>
        </>
      )}
    </>
  );
}
