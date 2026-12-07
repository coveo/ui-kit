import {expect, test} from './fixtures';
import {productList, waitForCommerceRequest, waitForHydration} from './utils';

test.describe('listing page', () => {
  test.beforeEach(async ({page}) => {
    await page.goto('/listings/surf-accessories');
  });

  test('renders the listing with its title', async ({page}) => {
    await expect(page.getByRole('heading', {name: 'Surf Accessories'})).toBeVisible();
    await expect(productList(page).getByRole('listitem')).toHaveCount(13);
  });

  test('renders the recommendation slots from the static state', async ({page}) => {
    for (const name of ['Popular bought products', 'Popular viewed products']) {
      await expect(page.getByRole('region', {name}).getByRole('listitem').first()).toContainText(
        'Chino khakis'
      );
    }
  });

  test('sorts the products from the browser and keeps the sort in the URL', async ({page}) => {
    await waitForHydration(page);

    const listingRequest = waitForCommerceRequest(page, 'listing');
    await page
      .getByRole('combobox', {name: 'Sort by:'})
      .selectOption({label: 'Price (Low to High)'});

    expect((await listingRequest).postDataJSON()).toMatchObject({
      sort: {sortCriteria: 'fields', fields: [{field: 'ec_price', direction: 'asc'}]},
    });
    await expect(page).toHaveURL(/[?&]sortCriteria=/);
    await expect(
      page.getByRole('combobox', {name: 'Sort by:'}).getByRole('option', {selected: true})
    ).toHaveText('Price (Low to High)');
  });

  test('fetches the products again in the context the visitor picks, and keeps it', async ({
    page,
  }) => {
    await waitForHydration(page);

    const listingRequest = waitForCommerceRequest(page, 'listing');
    await page.getByRole('combobox', {name: /Context/}).selectOption('fr-CA-CAD');

    expect((await listingRequest).postDataJSON()).toMatchObject({
      language: 'fr',
      country: 'CA',
      currency: 'CAD',
    });

    await expect(async () => {
      await page.reload();
      await expect(page.getByRole('combobox', {name: /Context/})).toHaveValue('fr-CA-CAD');
    }).toPass();
  });

  test('sends a query from the standalone search box to the search page', async ({page}) => {
    await waitForHydration(page);

    await page.getByRole('searchbox').fill('kayak');
    await page.getByRole('button', {name: 'Search', exact: true}).click();

    await expect(page).toHaveURL(/\/search\?q=kayak$/);
    await expect(page.locator('.Summary')).toHaveText(/for kayak$/);
  });

  test('sends a query from the standalone search box with the Enter key', async ({page}) => {
    await waitForHydration(page);

    await page.getByRole('searchbox').fill('kayak');
    await page.getByRole('searchbox').press('Enter');

    await expect(page).toHaveURL(/\/search\?q=kayak$/);
  });
});
