import {expect, query, test} from './fixtures.js';

test('should run a query and render its results', async ({page}) => {
  await page.goto('/');

  const searchBox = page.getByRole('textbox', {name: 'Search field'});
  await searchBox.fill(query);
  await searchBox.press('Enter');

  await expect(page.locator('atomic-query-summary')).toContainText(`for ${query}`);
  await expect(page.getByRole('link', {name: 'Sample Result 0'})).toBeVisible();
});
