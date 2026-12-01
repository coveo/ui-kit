import {expect, test} from './fixtures';
import {cartLink, productList, readCookie, waitForCommerceRequest, waitForHydration} from './utils';

const CLIENT_ID_COOKIE_NAME = 'coveo_visitorId';
const RETURNING_CLIENT_ID = '3f2b1a9c-0d4e-4f6a-8b7c-9d0e1f2a3b4c';
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

test.describe('navigator context', () => {
  test('sends no client ID for a visitor who has not accepted analytics', async ({
    page,
    context,
  }) => {
    await context.addCookies([
      {name: CLIENT_ID_COOKIE_NAME, value: RETURNING_CLIENT_ID, domain: 'localhost', path: '/'},
    ]);
    await page.goto('/search');
    await waitForHydration(page);

    expect(await readCookie(context, CLIENT_ID_COOKIE_NAME)).toBeUndefined();

    const searchRequest = waitForCommerceRequest(page, 'search');
    await page.getByRole('searchbox').fill('shoes');
    await page.getByRole('button', {name: 'Search', exact: true}).click();

    const body: unknown = (await searchRequest).postDataJSON();
    expect(body).not.toHaveProperty('clientId');
    expect(body).toMatchObject({context: {capture: false}});
  });

  test('sends no analytics event for a visitor who has not accepted analytics', async ({
    page,
    network,
  }) => {
    await page.goto('/listings/surf-accessories');

    // Adding a product from a listing sends a click event and a cart event for a tracked visitor.
    await productList(page).getByRole('button', {name: 'Add one to cart'}).first().click();
    await expect(cartLink(page)).toHaveText('Cart (1)');

    expect(network.analyticsEvents).toEqual([]);
  });

  test('keeps the client ID of a returning visitor who accepted analytics', async ({
    page,
    context,
  }) => {
    await context.addCookies([
      {name: 'analytics_consent', value: 'granted', domain: 'localhost', path: '/'},
      {name: CLIENT_ID_COOKIE_NAME, value: RETURNING_CLIENT_ID, domain: 'localhost', path: '/'},
    ]);
    await page.goto('/search');
    await waitForHydration(page);

    await expect(page.getByRole('region', {name: 'Analytics consent'})).toBeHidden();
    expect(await readCookie(context, CLIENT_ID_COOKIE_NAME)).toBe(RETURNING_CLIENT_ID);

    const searchRequest = waitForCommerceRequest(page, 'search');
    await page.getByRole('searchbox').fill('shoes');
    await page.getByRole('button', {name: 'Search', exact: true}).click();

    expect((await searchRequest).postDataJSON()).toMatchObject({
      clientId: RETURNING_CLIENT_ID,
      context: {capture: true},
    });
  });

  test('tracks the visitor from the moment they accept analytics', async ({
    page,
    context,
    network,
  }) => {
    await page.goto('/listings/surf-accessories');
    await waitForHydration(page);

    await page.getByRole('button', {name: 'Accept analytics'}).click();
    await expect(page.getByRole('region', {name: 'Analytics consent'})).toBeHidden();
    const clientId = await readCookie(context, CLIENT_ID_COOKIE_NAME);
    expect(clientId).toMatch(uuidPattern);

    // The page fetched a new static state, with the client ID, and hydrates it again.
    await waitForHydration(page);
    await productList(page).getByRole('button', {name: 'Add one to cart'}).first().click();

    await expect.poll(() => network.analyticsEvents.length).toBeGreaterThan(0);
    expect(network.analyticsEvents[0].postDataJSON()).toEqual(
      expect.arrayContaining([expect.objectContaining({meta: expect.objectContaining({clientId})})])
    );
  });
});
