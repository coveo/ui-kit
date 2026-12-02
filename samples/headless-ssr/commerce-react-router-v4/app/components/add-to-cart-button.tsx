import {useFetcher} from 'react-router';
import {useCartAction} from '@/app/hooks/use-cart-action';
import type {action} from '@/app/routes/cart.add';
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
  // Once the external cart has the item, the Headless cart takes its new quantity and sends the cart event.
  const {canAct} = useCartAction(fetcher.data, (cart, item) =>
    cart.updateItemQuantity(toCoveoCartItem(item))
  );

  return (
    <fetcher.Form method="post" action="/cart/add" onSubmit={onSubmit}>
      <input type="hidden" name="productName" value={name} />
      <input type="hidden" name="pricePerUnit" value={price} />
      <input type="hidden" name="uniqueId" value={productId} />
      <button type="submit" disabled={!canAct}>
        Add one to cart
      </button>
    </fetcher.Form>
  );
}
