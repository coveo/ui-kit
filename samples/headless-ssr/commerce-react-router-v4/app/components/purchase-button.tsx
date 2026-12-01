import {useEffect} from 'react';
import {useFetcher} from 'react-router';
import type {action} from '@/app/routes/cart.purchase';
import {useCart} from '@/lib/commerce-engine';

export default function PurchaseButton() {
  const fetcher = useFetcher<typeof action>();
  const {methods} = useCart();

  // Once the external cart has completed the purchase, the Headless cart sends the purchase event and
  // empties itself.
  useEffect(() => {
    if (fetcher.data && methods) {
      methods.purchase({
        id: fetcher.data.transactionId,
        revenue: fetcher.data.transactionRevenue,
      });
    }
  }, [fetcher.data, methods]);

  return (
    <fetcher.Form method="post" action="/cart/purchase">
      <button type="submit" disabled={!methods || fetcher.state !== 'idle'}>
        Purchase
      </button>
    </fetcher.Form>
  );
}
