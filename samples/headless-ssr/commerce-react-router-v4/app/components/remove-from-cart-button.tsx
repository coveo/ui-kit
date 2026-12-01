import {useFetcher} from 'react-router';
import {useCartAction} from '@/app/hooks/use-cart-action';
import type {action} from '@/app/routes/cart.remove';
import {toCoveoCartItem} from '@/utils/external-api-conversions';

export default function RemoveFromCartButton({
  productId,
  price,
  name,
}: {
  productId: string;
  price: number;
  name: string;
}) {
  const fetcher = useFetcher<typeof action>();
  // Once the external cart has removed one unit, the Headless cart takes the new quantity (0 when the
  // item is gone) and sends the cart event.
  const {canAct} = useCartAction(fetcher.data, (cart, item) =>
    cart.updateItemQuantity(item ? toCoveoCartItem(item) : {productId, name, price, quantity: 0})
  );

  return (
    <fetcher.Form method="post" action="/cart/remove">
      <input type="hidden" name="uniqueId" value={productId} />
      <button type="submit" disabled={!canAct}>
        Remove one from cart
      </button>
    </fetcher.Form>
  );
}
