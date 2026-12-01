import {useEffect} from 'react';
import {useFetcher} from 'react-router';
import type {action} from '@/app/routes/cart.add';
import {useCart} from '@/lib/commerce-engine';
import {toCoveoCartItem} from '@/utils/external-api-conversions';

export default function AddToCartButton({
  productId,
  price,
  name,
  onSubmit,
}: {
  productId: string;
  price: number;
  name: string;
  onSubmit?: () => void;
}) {
  const fetcher = useFetcher<typeof action>();
  const {methods} = useCart();

  // Once the external cart has the item, the Headless cart takes its new quantity and sends the cart event.
  useEffect(() => {
    if (fetcher.data && methods) {
      methods.updateItemQuantity(toCoveoCartItem(fetcher.data));
    }
  }, [fetcher.data, methods]);

  return (
    <fetcher.Form method="post" action="/cart/add" onSubmit={onSubmit}>
      <input type="hidden" name="productName" value={name} />
      <input type="hidden" name="pricePerUnit" value={price} />
      <input type="hidden" name="uniqueId" value={productId} />
      <button type="submit" disabled={!methods || fetcher.state !== 'idle'}>
        Add one to cart
      </button>
    </fetcher.Form>
  );
}
