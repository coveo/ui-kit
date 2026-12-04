import {expect, test} from './fixtures.js';

test.describe('Standalone search box', () => {
  for (const query of ['rock & roll', '50% off']) {
    test(`should restore "${query}" on the search page`, async ({page}) => {
      const pageErrors: Error[] = [];
      page.on('pageerror', (error) => pageErrors.push(error));

      await page.goto('/');
      const standaloneSearchBox = page.getByLabel('Enter query');
      await standaloneSearchBox.fill(query);
      await standaloneSearchBox.press('Enter');

      await expect(page).toHaveURL(/\/search#/);
      await expect(page.locator('#search-box')).toHaveValue(query);
      expect(pageErrors).toEqual([]);
    });
  }
});
