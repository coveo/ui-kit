import {test as base, expect} from '@playwright/test';
import {CartPageObject} from './page-objects/cart.page';
import {FacetPageObject} from './page-objects/facet.page';
import {RecommendationsPageObject} from './page-objects/recommendations.page';
import {SearchPageObject} from './page-objects/search.page';
import {SortPageObject} from './page-objects/sort.page';

const isCommerceApiCall = (url: string) => url.includes('/commerce/v2');
export const isAnalyticsEvent = (url: string) => url.includes('/events/v1');

interface Fixtures {
  coveoApiCalls: void;
  cart: CartPageObject;
  facet: FacetPageObject;
  recommendations: RecommendationsPageObject;
  search: SearchPageObject;
  sort: SortPageObject;
}

export const test = base.extend<Fixtures>({
  /**
   * Every Coveo Commerce API call, from the server and from the browser, goes to the
   * @mswjs/http-middleware mock server through the engine's proxyBaseUrl. The browser half
   * depends on the root layout publishing MOCK_API_URL.
   *
   * This fixture fails the test when a browser Commerce API call reaches the live API or does
   * not succeed against the mock: Headless keeps the server-rendered state when a request
   * fails, so the assertions would otherwise pass against stale data.
   *
   * The engine sends its analytics events to Coveo's analytics endpoint, not through the
   * proxyBaseUrl, so they are answered here, before they leave the browser.
   */
  coveoApiCalls: [
    async ({page}, use) => {
      const problems: string[] = [];

      await page.route(
        (url) => url.hostname !== 'localhost' && isCommerceApiCall(url.pathname),
        async (route) => {
          problems.push(`reached the live API: ${route.request().url()}`);
          await route.abort();
        }
      );
      await page.route(
        (url) => isAnalyticsEvent(url.pathname),
        (route) => route.fulfill({status: 202})
      );

      page.on('requestfailed', (request) => {
        const url = request.url();
        const errorText = request.failure()?.errorText;
        // A navigation cancels the requests of the page it leaves.
        if (errorText === 'net::ERR_ABORTED') {
          return;
        }
        if (isCommerceApiCall(url) && new URL(url).hostname === 'localhost') {
          problems.push(`request failed: ${url} (${errorText})`);
        }
      });

      page.on('response', (response) => {
        if (isCommerceApiCall(response.url()) && !response.ok()) {
          problems.push(`responded ${response.status()}: ${response.url()}`);
        }
      });

      await use();

      expect(
        problems,
        'Commerce API calls made by the browser did not all reach the mock server'
      ).toEqual([]);
    },
    {auto: true},
  ],
  cart: async ({page}, use) => {
    await use(new CartPageObject(page));
  },
  facet: async ({page}, use) => {
    await use(new FacetPageObject(page));
  },
  recommendations: async ({page}, use) => {
    await use(new RecommendationsPageObject(page));
  },
  search: async ({page}, use) => {
    await use(new SearchPageObject(page));
  },
  sort: async ({page}, use) => {
    await use(new SortPageObject(page));
  },
});

export {expect};
