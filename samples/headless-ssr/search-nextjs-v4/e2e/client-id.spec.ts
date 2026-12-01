import type {BrowserContext, Page, Request} from '@playwright/test';
import {expect, test} from './fixtures';
import {gotoAndHydrate, routes, submitQuery, waitForHydration} from './utils';

const clientIdCookieName = 'coveo_visitorId';
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const readClientIdCookie = async (context: BrowserContext) =>
  (await context.cookies()).find((cookie) => cookie.name === clientIdCookieName)?.value;

const isSearchRequest = (request: Request) =>
  request.method() === 'POST' && new URL(request.url()).pathname === '/rest/search/v2';

/**
 * Submits a query and returns the body of the search request it sends.
 */
async function searchRequestBody(page: Page) {
  const searchRequest = page.waitForRequest(isSearchRequest);
  await submitQuery(page, 'abc');
  return (await searchRequest).postDataJSON();
}

test.describe('client ID', () => {
  test.describe('when the visitor agreed to analytics', () => {
    test.beforeEach(async ({context}) => {
      await context.addCookies([
        {name: 'analytics_consent', value: 'granted', domain: 'localhost', path: '/'},
      ]);
    });

    test('stores the client ID of a new visitor in a cookie and keeps it on the next request', async ({
      page,
      context,
    }) => {
      await page.goto('/react');
      const firstClientId = await readClientIdCookie(context);
      expect(firstClientId).toMatch(uuidPattern);

      await page.goto('/generic');
      expect(await readClientIdCookie(context)).toBe(firstClientId);
    });

    for (const route of routes) {
      test(`sends the client ID of the cookie with the searches of the ${route} page`, async ({
        page,
        context,
      }) => {
        await gotoAndHydrate(page, `/${route}`);
        const clientId = await readClientIdCookie(context);

        const {analytics} = await searchRequestBody(page);

        expect(analytics.clientId).toBe(clientId);
        expect(analytics.capture).toBe(true);
      });
    }
  });

  test.describe('when the visitor has not agreed to analytics', () => {
    for (const route of routes) {
      test(`stores no client ID and sends no analytics with the searches of the ${route} page`, async ({
        page,
        context,
      }) => {
        await gotoAndHydrate(page, `/${route}`);

        expect(await readClientIdCookie(context)).toBeUndefined();
        expect(await searchRequestBody(page)).not.toHaveProperty('analytics');
      });
    }

    for (const route of routes) {
      test(`starts tracking on the ${route} page once the visitor accepts`, async ({
        page,
        context,
      }) => {
        await gotoAndHydrate(page, `/${route}`);

        await page.getByRole('button', {name: 'Accept analytics'}).click();
        // The refresh hides the banner and brings a new static state in the same render: the page is
        // hydrated again once the engine of that state, which has the client ID, is in.
        await expect(page.getByRole('region', {name: 'Analytics consent'})).toBeHidden();
        await waitForHydration(page);
        const clientId = await readClientIdCookie(context);
        expect(clientId).toMatch(uuidPattern);

        const {analytics} = await searchRequestBody(page);

        expect(analytics.clientId).toBe(clientId);
      });
    }
  });
});
