import {useEffect, useRef} from 'react';
import {useFetchers} from 'react-router';
import {useCart} from '@/lib/commerce-engine';

type CartMethods = NonNullable<ReturnType<typeof useCart>['methods']>;

/**
 * Hands the result of a cart action (an action under `/cart/`) to the Headless cart, which sends the
 * analytics event. Each result goes to the cart once: a result that comes back before the page is
 * hydrated waits for the cart controller, and a result already handed over is not handed over again
 * to the cart of a page hydrated later, for example after the visitor answers the analytics banner.
 *
 * Also tells whether the cart can take an action: one cart action runs at a time, because each one
 * rewrites the whole cart cookie.
 */
export function useCartAction<TResult>(
  result: TResult | undefined,
  applyResult: (cart: CartMethods, result: TResult) => void
) {
  const {methods} = useCart();
  const appliedResult = useRef<TResult | undefined>(undefined);
  const isCartBusy = useFetchers().some(
    (fetcher) => fetcher.state !== 'idle' && fetcher.formAction?.startsWith('/cart/')
  );

  useEffect(() => {
    if (result === undefined || methods === undefined || result === appliedResult.current) {
      return;
    }

    appliedResult.current = result;
    applyResult(methods, result);
  });

  return {canAct: methods !== undefined && !isCartBusy};
}
