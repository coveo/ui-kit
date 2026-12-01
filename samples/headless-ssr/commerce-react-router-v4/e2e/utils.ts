import {type BrowserContext, expect, type Page} from '@playwright/test';

/**
 * Waits until Headless has hydrated the static state of the page: until then, the controls that need
 * a live controller, such as the context dropdown, are disabled.
 */
export async function waitForHydration(page: Page) {
  await expect(page.getByRole('combobox', {name: /Context/})).toBeEnabled();
}

/**
 * Waits for the next request that the browser sends to a Commerce API endpoint.
 */
export function waitForCommerceRequest(page: Page, endpoint: 'search' | 'listing') {
  return page.waitForRequest(
    (request) =>
      request.method() === 'POST' &&
      new URL(request.url()).pathname.endsWith(`/commerce/v2/${endpoint}`)
  );
}

export function cartLink(page: Page) {
  return page.getByRole('navigation').getByRole('link', {name: /^Cart/});
}

export function productList(page: Page) {
  return page.getByRole('list', {name: 'Product List'});
}

export async function readCookie(context: BrowserContext, name: string) {
  return (await context.cookies()).find((cookie) => cookie.name === name)?.value;
}
