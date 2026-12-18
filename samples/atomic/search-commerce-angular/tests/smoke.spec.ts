import {expect, test} from '@playwright/test';

test.describe('smoke test', () => {
  // Setting viewport size
  test.use({
    viewport: {width: 2000, height: 2000},
  });

  test.describe('search', () => {
    test('should load and search without zone.js', async ({page}) => {
      // Visit the specified URL
      await page.goto('http://localhost:4200/atomic-search-angular');

      // The sample runs with zoneless change detection. This checks that the wrapped search
      // interface loads and searches without zone.js; Atomic renders the results itself, so it
      // doesn't check that Angular refreshed one of its own views.
      expect(await page.evaluate(() => 'Zone' in window)).toBe(false);

      // Check if the search box exists and interact with it
      const searchBox = page.locator('atomic-search-box');
      await expect(searchBox).toBeVisible();

      // The search box accepts input before the first search returns, and that response
      // replaces the box's text with the query it ran (empty). Wait for the first results
      // so the typed query isn't wiped before Enter submits it.
      const querySummary = page.locator('atomic-query-summary div[part="container"]');
      await querySummary.waitFor();

      const textArea = searchBox.locator('textarea[part="textarea"]');
      await textArea.fill('test');
      await textArea.press('Enter');

      // Check if the facet is visible
      const facet = page.locator('atomic-facet').first();
      await expect(facet).toBeVisible();

      // Check if the query summary contains the expected text
      await expect(querySummary).toContainText(/Results 1-[1-9]/);
      await expect(querySummary).toContainText('for test');

      // Check if the result list and results exist
      const resultList = page.locator('atomic-result-list');
      await expect(resultList).toBeVisible();
      const result = resultList.locator('atomic-result').first();
      await expect(result).toBeVisible();
    });
  });

  test.describe('commerce', () => {
    test('should load and search without zone.js', async ({page}) => {
      // Visit the specified URL
      await page.goto('http://localhost:4200/atomic-commerce-angular');
      expect(await page.evaluate(() => 'Zone' in window)).toBe(false);

      // Check if the search box exists and interact with it
      const searchBox = page.locator('atomic-commerce-search-box');
      await expect(searchBox).toBeVisible();
      // Wait for the first products, so the typed query isn't wiped by the first response.
      await expect(
        page.locator('atomic-commerce-product-list atomic-product').first()
      ).toBeVisible();

      // Only submitting the typed query sends a search request for it.
      const searchForPants = page.waitForResponse(
        (response) =>
          new URL(response.url()).pathname.endsWith('/commerce/v2/search') &&
          response.request().postDataJSON()?.query === 'pants' &&
          response.ok()
      );
      const textArea = searchBox.locator('textarea[part="textarea"]');
      await textArea.fill('pants');
      await textArea.press('Enter');
      await searchForPants;

      // Check if the facet is visible
      const facet = page.locator('atomic-commerce-facet').first();
      await expect(facet).toBeVisible();

      // Check if the product list and products exist
      const productList = page.locator('atomic-commerce-product-list');
      await expect(productList).toBeVisible();
      const product = productList.locator('atomic-product').first();
      await expect(product).toBeVisible();
    });
  });
});
