import {expect, test} from './fixture';

test.describe('When using a list layout', () => {
  test.beforeEach(async ({resultList}) => {
    await resultList.load();
  });

  test.describe('when clicking a result', () => {
    test.beforeEach(async ({result}) => {
      await result.hydrated.first().click();
    });

    test('should not navigate', async ({page}) => {
      expect(page.url()).toContain('/iframe.html');
    });
  });
});

test.describe('When using a grid layout', () => {
  test.beforeEach(async ({resultList}) => {
    await resultList.load({story: 'grid'});
  });

  test.describe('when clicking a result', () => {
    let resultUrl: string;

    test.beforeEach(async ({page, result}) => {
      const firstResult = result.hydrated.first();
      const href = await firstResult.locator('a[href]').first().getAttribute('href');
      expect(href).toBeTruthy();
      resultUrl = href!;

      // Stub the external page so the test doesn't depend on the live site's redirects.
      await page.route(resultUrl, (route) =>
        route.fulfill({
          status: 200,
          contentType: 'text/html',
          body: '<!doctype html><title>Stub</title>',
        })
      );

      await firstResult.click();
    });

    test("should navigate to the result's URL", async ({page}) => {
      await expect(page).toHaveURL(resultUrl);
    });
  });
});

test.describe('When using a table layout', () => {
  test.beforeEach(async ({resultList}) => {
    await resultList.load({story: 'table-display'});
  });

  test.describe('when clicking a result', () => {
    test.beforeEach(async ({result}) => {
      await result.hydrated.first().click();
    });

    test('should not navigate', async ({page}) => {
      expect(page.url()).toContain('/iframe.html');
    });
  });
});
