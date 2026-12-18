import {expect, type Request, test as base} from '@playwright/test';

const isCommerceApiCall = (url: URL) => url.pathname.includes('/commerce/v2/');
const isSampleConfiguration = (url: URL) =>
  url.href === 'https://static.cloud.coveo.com/sample-config/v1/sample-config.json';
const isAnalyticsEvent = (url: URL) =>
  /^\/rest\/organizations\/[^/]+\/events\/v1/.test(url.pathname);

interface Network {
  /**
   * The analytics events that the browser sent. The fixture answers them itself: they never reach the
   * sample organization.
   */
  analyticsEvents: Request[];
}

/**
 * Every Coveo Commerce API call, from the server (SSR) and from the browser (hydration and
 * interactions), is routed to the @mswjs/http-middleware mock server through the engine's
 * `proxyBaseUrl`. The browser half depends on the root layout publishing MOCK_API_URL to the browser.
 *
 * This fixture keeps the browser off the network. It fails the test when a Commerce API call reaches
 * another host or does not succeed against the mock: Headless leaves the server-rendered state in
 * place when a request fails, so assertions would keep passing against stale data. It answers the
 * analytics events itself, lets the browser load the sample configuration that the engine
 * configuration reads at runtime, and drops every other external request, such as the product images.
 */
export const test = base.extend<{network: Network}>({
  network: [
    async ({page}, use) => {
      const problems: string[] = [];
      const analyticsEvents: Request[] = [];

      await page.route(
        (url) => url.hostname !== 'localhost' && !isSampleConfiguration(url),
        async (route) => {
          const request = route.request();
          const url = new URL(request.url());
          if (isAnalyticsEvent(url)) {
            analyticsEvents.push(request);
            await route.fulfill({
              status: 202,
              headers: {
                'Access-Control-Allow-Origin': request.headers().origin ?? '*',
                'Access-Control-Allow-Credentials': 'true',
              },
            });
            return;
          }
          if (isCommerceApiCall(url)) {
            problems.push(`reached the live API: ${url.href}`);
          }
          await route.abort();
        }
      );

      page.on('requestfailed', (request) => {
        const url = new URL(request.url());
        const errorText = request.failure()?.errorText;
        // A navigation cancels the requests in flight: that is not a failure of the mock.
        if (
          url.hostname === 'localhost' &&
          isCommerceApiCall(url) &&
          errorText !== 'net::ERR_ABORTED'
        ) {
          problems.push(`request failed: ${url.href} (${errorText})`);
        }
      });

      page.on('response', (response) => {
        const url = new URL(response.url());
        if (url.hostname === 'localhost' && isCommerceApiCall(url) && !response.ok()) {
          problems.push(`responded ${response.status()}: ${url.href}`);
        }
      });

      await use({analyticsEvents});

      expect(
        problems,
        'Commerce API calls made by the browser did not all reach the mock server'
      ).toEqual([]);
    },
    {auto: true},
  ],
});

export {expect};
