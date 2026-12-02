import {useFetcher} from 'react-router';
import {useCartAction} from '@/app/hooks/use-cart-action';
import type {action} from '@/app/routes/cart.purchase';

export default function PurchaseButton() {
  const fetcher = useFetcher<typeof action>();
  // Once the external cart has completed the purchase, the Headless cart sends the purchase event and
  // empties itself.
  const {canAct} = useCartAction(fetcher.data, (cart, purchase) =>
    cart.purchase({id: purchase.transactionId, revenue: purchase.transactionRevenue})
  );

  return (
    <fetcher.Form method="post" action="/cart/purchase">
      <button type="submit" disabled={!canAct}>
        Purchase
      </button>
    </fetcher.Form>
  );
}
