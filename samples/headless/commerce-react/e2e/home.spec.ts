import {test, expect} from './fixtures.js';

test.describe('Home Page', () => {
  test('should load and display the search box', async ({page}) => {
    await page.goto('/');
    const searchBox = page.getByLabel('Enter query');
    await expect(searchBox).toBeVisible();
  });

  test('should perform a search and display products', async ({page}) => {
    await page.goto('/');
    const searchBox = page.getByLabel('Enter query');
    await searchBox.press('Enter');

    // `.ProductList` is the home page's recommendation list; the search page shows `.ResultList`.
    await expect(page).toHaveURL(/\/search/);
    const resultList = page.locator('css=.ResultList');
    await expect(resultList).toBeVisible();

    const resultItems = await resultList.getByRole('listitem').all();
    expect(resultItems.length).toBeGreaterThan(0);
  });

  test('should display the facets', async ({page}) => {
    await page.goto('/');
    const searchBox = page.getByLabel('Enter query');
    await searchBox.press('Enter');

    const facetsSection = page.getByRole('group', {name: 'Brand'});
    await expect(facetsSection).toBeVisible();
  });

  test('should change the number of products per page', async ({page}) => {
    await page.goto('/');
    await page.getByLabel('Enter query').press('Enter');

    const productsPerPage = page.getByRole('radiogroup', {name: 'Products per page'});
    await expect(productsPerPage.getByRole('radio', {name: '12'})).toBeChecked();

    const pageSizeResponse = page.waitForResponse(
      (response) =>
        response.url().includes('/commerce/v2/search') &&
        response.request().postDataJSON()?.perPage === 24
    );
    await productsPerPage.getByText('24', {exact: true}).click();
    const response = await pageSizeResponse;
    expect(response.ok()).toBe(true);
    expect((await response.json()).pagination.perPage).toBe(24);

    await expect(productsPerPage.getByRole('radio', {name: '24'})).toBeChecked();
  });
});
