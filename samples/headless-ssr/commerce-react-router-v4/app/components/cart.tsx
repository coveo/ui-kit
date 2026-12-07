import {useCart, useCommerceContext} from '@/lib/commerce-engine';
import {formatCurrency} from '@/utils/format-utils';
import AddToCartButton from './add-to-cart-button';
import PurchaseButton from './purchase-button';
import RemoveFromCartButton from './remove-from-cart-button';

export default function Cart() {
  const {state} = useCart();
  const {
    state: {language, currency},
  } = useCommerceContext();

  if (state.items.length === 0) {
    return <p>Cart is empty</p>;
  }

  return (
    <>
      <ul aria-label="Cart items">
        {state.items.map((item) => (
          <li key={item.productId}>
            <h3>{item.name}</h3>
            <p>Price: {formatCurrency(item.price, language, currency)}</p>
            <p>Quantity: {item.quantity}</p>
            <AddToCartButton productId={item.productId} name={item.name} price={item.price} />
            <RemoveFromCartButton productId={item.productId} name={item.name} price={item.price} />
          </li>
        ))}
      </ul>
      <p>Total: {formatCurrency(state.totalPrice, language, currency)}</p>
      <PurchaseButton />
    </>
  );
}
