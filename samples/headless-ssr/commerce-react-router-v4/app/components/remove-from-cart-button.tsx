import {useEffect} from 'react';
import {useFetcher} from 'react-router';
import type {action} from '@/app/routes/cart.remove';
import {useCart} from '@/lib/commerce-engine';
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
  const {methods} = useCart();

  // Once the external cart has removed one unit, the Headless cart takes the new quantity (0 when the
  // item is gone) and sends the cart event.
  useEffect(() => {
    if (fetcher.data === undefined || !methods) {
      return;
    }

    methods.updateItemQuantity(
      fetcher.data ? toCoveoCartItem(fetcher.data) : {productId, name, price, quantity: 0}
    );
  }, [fetcher.data, methods, name, price, productId]);

  return (
    <fetcher.Form method="post" action="/cart/remove">
      <input type="hidden" name="uniqueId" value={productId} />
      <button type="submit" disabled={!methods || fetcher.state !== 'idle'}>
        Remove one from cart
      </button>
    </fetcher.Form>
  );
}
