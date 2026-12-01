import {expect, test} from './fixtures';
import {cartLink, productList, waitForHydration} from './utils';

test.describe('product listing page', () => {
  test.beforeEach(async ({page}) => {
    await page.goto('/listings/surf-accessories');
  });

  test('server-renders the product list with products', async ({page}) => {
    await expect(productList(page)).toBeVisible();
    await expect(productList(page).getByRole('listitem').first()).toContainText('Blue Lagoon Mat');
  });

  test('renders the facets', async ({page}) => {
    await expect(page.getByRole('group', {name: 'Brand'})).toBeVisible();
  });

  test('renders the results summary', async ({page}) => {
    await expect(page.getByText('Showing results 1 - 13 of 13')).toBeVisible();
  });

  test('shows the cart quantity once a product is added to the cart', async ({page}) => {
    await productList(page).getByRole('button', {name: 'Add one to cart'}).first().click();
    await expect(cartLink(page)).toHaveText('Cart (1)');
  });
});

test.describe('search page', () => {
  test('renders the search box', async ({page}) => {
    await page.goto('/search');
    await expect(page.getByRole('searchbox')).toBeVisible();
  });

  test('renders products for a query', async ({page}) => {
    await page.goto('/search');
    await waitForHydration(page);

    const searchBox = page.getByRole('searchbox');
    await searchBox.fill('bag');
    await searchBox.press('Enter');

    await expect(page).toHaveURL(/[?&]q=bag/);
    await expect(productList(page).getByRole('listitem').first()).toBeVisible();
  });
});

test('serves pages rendered on the server, with the data of the mock API', async ({request}) => {
  const listingPage = await (await request.get('/listings/surf-accessories')).text();
  expect(listingPage).toContain('Blue Lagoon Mat');

  const searchPage = await (await request.get('/search?q=shoes')).text();
  expect(searchPage).toContain('Chino khakis');
});
