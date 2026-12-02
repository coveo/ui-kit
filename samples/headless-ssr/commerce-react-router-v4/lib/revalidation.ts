import type {ShouldRevalidateFunctionArgs} from 'react-router';

/**
 * Whether a page runs its loader again, and so fetches a new static state, after a navigation or a
 * form submission.
 *
 * Once the page is hydrated, Headless keeps it up to date in the browser. A change of the cart, of the
 * context or of the search parameters (which only changes the query string of the URL) needs no new
 * static state: fetching one would send the commerce requests of the page again. Answering the
 * analytics banner does need one, because it changes the navigator context of the page.
 */
export function shouldRevalidatePage({
  currentUrl,
  nextUrl,
  formAction,
  defaultShouldRevalidate,
}: ShouldRevalidateFunctionArgs) {
  if (formAction === '/analytics-consent') {
    return true;
  }
  if (formAction !== undefined || currentUrl.pathname === nextUrl.pathname) {
    return false;
  }
  return defaultShouldRevalidate;
}

/**
 * Whether the root loader runs again. Its data (the cart count and the analytics consent) changes
 * only through the actions, so a navigation, such as a change of the search parameters, keeps it and
 * completes without waiting for the server.
 */
export function shouldRevalidateRoot({
  formMethod,
  defaultShouldRevalidate,
}: ShouldRevalidateFunctionArgs) {
  return formMethod !== undefined && defaultShouldRevalidate;
}
