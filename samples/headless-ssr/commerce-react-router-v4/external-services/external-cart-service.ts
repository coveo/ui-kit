/**
 * This module is meant to simulate an API that interacts with a cart managed through an external system.
 *
 * For the sake of simplicity, the cart lives in a cookie of the visitor's browser: each visitor has a
 * cart of their own, and the server keeps no state. The functions that change the cart return the
 * `Set-Cookie` header that stores the new cart, so two changes sent at once would overwrite each
 * other: the cart buttons send one at a time (see `app/hooks/use-cart-action.ts`). In a real
 * storefront, these functions call the commerce system.
 */
import {readCookie, serializeCookie} from '@/lib/cookies.server';

export type ExternalCartItem = {
  uniqueId: string;
  productName: string;
  pricePerUnit: number;
  totalQuantity: number;
};

type ExternalCartPurchaseResponse = {
  transactionId: string;
  transactionRevenue: number;
};

const CART_COOKIE_NAME = 'external_cart';
const ONE_DAY_IN_SECONDS = 60 * 60 * 24;

// The cookie comes from the browser: keep only what has the shape of a cart item.
function isCartItem(value: unknown): value is ExternalCartItem {
  return (
    typeof value === 'object' &&
    value !== null &&
    'uniqueId' in value &&
    typeof value.uniqueId === 'string' &&
    'productName' in value &&
    typeof value.productName === 'string' &&
    'pricePerUnit' in value &&
    typeof value.pricePerUnit === 'number' &&
    'totalQuantity' in value &&
    typeof value.totalQuantity === 'number'
  );
}

function serializeCart(items: ExternalCartItem[]) {
  return serializeCookie(CART_COOKIE_NAME, JSON.stringify(items), {
    maxAge: ONE_DAY_IN_SECONDS,
    httpOnly: true,
  });
}

async function getItems(request: Request): Promise<ExternalCartItem[]> {
  const cookie = readCookie(request, CART_COOKIE_NAME);
  if (!cookie) {
    return [];
  }

  try {
    const items: unknown = JSON.parse(cookie);
    return Array.isArray(items) ? items.filter(isCartItem) : [];
  } catch {
    return [];
  }
}

async function getTotalCount(request: Request) {
  return (await getItems(request)).reduce((total, item) => total + item.totalQuantity, 0);
}

async function addItem(request: Request, newItem: Omit<ExternalCartItem, 'totalQuantity'>) {
  const items = await getItems(request);
  const existingItem = items.find((item) => item.uniqueId === newItem.uniqueId);
  const item = {...newItem, totalQuantity: (existingItem?.totalQuantity ?? 0) + 1};
  const updatedItems = existingItem
    ? items.map((cartItem) => (cartItem === existingItem ? item : cartItem))
    : [...items, item];

  return {item, setCookie: serializeCart(updatedItems)};
}

async function removeItem(request: Request, uniqueId: string) {
  const items = await getItems(request);
  const existingItem = items.find((item) => item.uniqueId === uniqueId);
  if (!existingItem) {
    return {item: null, setCookie: serializeCart(items)};
  }

  if (existingItem.totalQuantity <= 1) {
    return {item: null, setCookie: serializeCart(items.filter((item) => item !== existingItem))};
  }

  const item = {...existingItem, totalQuantity: existingItem.totalQuantity - 1};
  return {
    item,
    setCookie: serializeCart(
      items.map((cartItem) => (cartItem === existingItem ? item : cartItem))
    ),
  };
}

async function purchase(request: Request) {
  const items = await getItems(request);
  const purchase: ExternalCartPurchaseResponse = {
    transactionId: crypto.randomUUID(),
    transactionRevenue: items.reduce(
      (total, item) => total + item.pricePerUnit * item.totalQuantity,
      0
    ),
  };

  return {purchase, setCookie: serializeCart([])};
}

const externalCartService = {getItems, getTotalCount, addItem, removeItem, purchase};
export default externalCartService;
