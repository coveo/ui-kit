import {expect, test as base} from '@playwright/test';

const isSearchApiCall = (url: URL) => url.pathname.startsWith('/rest/search/v2');

/**
 * Every Coveo Search API call, from the server (SSR) and from the browser (hydration and interactions),
 * is routed to the @mswjs/http-middleware mock server through the engine's `search.proxyBaseUrl`. The
 * browser half depends on the root layout publishing MOCK_API_URL to the browser.
 *
 * This fixture fails the test when a browser Search API call either reaches the live API or does not
 * succeed against the mock. Both cases otherwise go unnoticed: Headless leaves the server-rendered
 * state in place when a request fails, so assertions keep passing against stale data instead of what
 * they mean to check.
 */
export const test = base.extend<{checkSearchApiCalls: void}>({
  checkSearchApiCalls: [
    async ({page}, use) => {
      const problems: string[] = [];

      await page.route(
        (url) => url.hostname !== 'localhost' && isSearchApiCall(url),
        async (route) => {
          problems.push(`reached the live API: ${route.request().url()}`);
          await route.abort();
        }
      );

      page.on('requestfailed', (request) => {
        const url = new URL(request.url());
        if (url.hostname === 'localhost' && isSearchApiCall(url)) {
          problems.push(`request failed: ${request.url()} (${request.failure()?.errorText})`);
        }
      });

      page.on('response', (response) => {
        if (isSearchApiCall(new URL(response.url())) && !response.ok()) {
          problems.push(`responded ${response.status()}: ${response.url()}`);
        }
      });

      await use();

      expect(
        problems,
        'Search API calls made by the browser did not all reach the mock server'
      ).toEqual([]);
    },
    {auto: true},
  ],
});

export {expect};
