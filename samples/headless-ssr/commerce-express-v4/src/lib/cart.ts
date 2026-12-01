import type {CartItem} from '@coveo/headless/ssr-commerce-next';

/**
 * Shared, environment-agnostic helpers for the cart cookie that simulates an
 * external cart system. This module is imported by both the server (parses the
 * incoming `Cookie` header to seed the initial state) and the client (reads and
 * writes `document.cookie`), so it must not reference `document` or `window`.
 */

/** Name of the cookie used to persist the cart (matches the Next.js sample). */
export const CART_COOKIE = 'headless-cart';

/** How long the cart cookie lives, in seconds (24 hours). */
export const CART_COOKIE_MAX_AGE = 60 * 60 * 24;

/**
 * Validates a value parsed from the (user-controlled) cookie, with the rules
 * Headless applies to cart items: a non-empty product ID and a price and
 * quantity of 0 or more. Anything else is dropped, so a tampered cookie can
 * never inject unexpected data into a render, nor make `fetchStaticState()`
 * reject the cart.
 */
function isCartItem(value: unknown): value is CartItem {
  return (
    typeof value === 'object' &&
    value !== null &&
    'productId' in value &&
    typeof value.productId === 'string' &&
    value.productId !== '' &&
    'name' in value &&
    typeof value.name === 'string' &&
    'price' in value &&
    typeof value.price === 'number' &&
    value.price >= 0 &&
    'quantity' in value &&
    typeof value.quantity === 'number' &&
    value.quantity >= 0
  );
}

/**
 * Parses the cart items from a raw cookie string — either a server-side
 * `Cookie` request header or the client-side `document.cookie`. Returns an
 * empty cart when the cookie is absent or malformed.
 */
export function parseCartItems(cookieHeader: string | undefined | null): CartItem[] {
  if (!cookieHeader) {
    return [];
  }

  const entry = cookieHeader
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${CART_COOKIE}=`));
  if (!entry) {
    return [];
  }

  try {
    const parsed: unknown = JSON.parse(decodeURIComponent(entry.slice(CART_COOKIE.length + 1)));
    return Array.isArray(parsed) ? parsed.filter(isCartItem) : [];
  } catch {
    return [];
  }
}

/** Serializes cart items into the string stored as the cookie value. */
export function serializeCartItems(items: CartItem[]): string {
  return JSON.stringify(items);
}
