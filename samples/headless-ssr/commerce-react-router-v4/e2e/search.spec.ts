import {expect, test} from './fixtures';
import {productList, waitForCommerceRequest, waitForHydration} from './utils';

test.describe('search page', () => {
  test('renders the query of the URL on the server', async ({page}) => {
    await page.goto('/search?q=shoes');

    await expect(page.getByRole('searchbox')).toHaveValue('shoes');
    await expect(page.locator('.Summary')).toHaveText('Showing results 1 - 48 of 632 for shoes');
    await expect(productList(page).getByRole('listitem').first()).toContainText('Chino khakis');
  });

  test.describe('when searching for a query', () => {
    test.beforeEach(async ({page}) => {
      await page.goto('/search');
      await waitForHydration(page);
    });

    test('shows query suggestions while typing', async ({page}) => {
      await page.getByRole('searchbox').fill('coveo');

      await expect(page.getByRole('button', {name: 'coveo platform'})).toBeVisible();
    });

    test('searches for the suggestion the visitor clicks', async ({page}) => {
      await page.getByRole('searchbox').fill('coveo');
      await page.getByRole('button', {name: 'coveo platform'}).click();

      await expect(page).toHaveURL(/[?&]q=coveo(\+|%20)platform/);
    });

    test('closes the suggestions when the focus leaves the search box', async ({page}) => {
      await page.getByRole('searchbox').fill('coveo');
      await expect(page.getByRole('button', {name: 'coveo platform'})).toBeVisible();

      await page.getByRole('heading', {name: 'Search', exact: true}).click();

      await expect(page.getByRole('button', {name: 'coveo platform'})).toBeHidden();
    });

    test('sends the query from the browser and keeps it in the URL', async ({page}) => {
      const searchRequest = waitForCommerceRequest(page, 'search');
      await page.getByRole('searchbox').fill('shoes');
      await page.getByRole('button', {name: 'Search', exact: true}).click();

      expect((await searchRequest).postDataJSON()).toMatchObject({query: 'shoes'});
      await expect(page).toHaveURL(/\/search\?q=shoes$/);
      await expect(page.locator('.Summary')).toHaveText(/for shoes$/);
    });
  });

  test.describe('when selecting a facet value', () => {
    test.beforeEach(async ({page}) => {
      await page.goto('/search');
      await waitForHydration(page);
      // `check()` reads the checkbox right after the click, before React renders the new state.
      await page.getByRole('checkbox', {name: "Select facet value 'Adidas'"}).click();
      await expect(
        page.getByRole('checkbox', {name: "Deselect facet value 'Adidas'"})
      ).toBeChecked();
    });

    test('shows the selection in the facet, the breadcrumbs and the URL', async ({page}) => {
      await expect(page.getByRole('button', {name: 'Brand: Adidas X'})).toBeVisible();
      await expect(page).toHaveURL(/[?&]f-ec_brand=Adidas/);
    });

    test('goes back to the previous selection with the back button', async ({page}) => {
      await expect(page).toHaveURL(/[?&]f-ec_brand=Adidas/);

      const searchRequest = waitForCommerceRequest(page, 'search');
      await page.goBack();

      await searchRequest;
      await expect(page).toHaveURL(/\/search$/);
      await expect(
        page.getByRole('checkbox', {name: "Select facet value 'Adidas'"})
      ).not.toBeChecked();
      await expect(page.getByRole('button', {name: 'Brand: Adidas X'})).toBeHidden();
    });
  });

  test('keeps a change made while the URL of the previous one is pending', async ({page}) => {
    await page.goto('/search');
    await waitForHydration(page);

    await page.getByRole('checkbox', {name: "Select facet value 'Adidas'"}).click();
    await page
      .getByRole('combobox', {name: 'Sort by:'})
      .selectOption({label: 'Price (Low to High)'});

    await expect(page).toHaveURL(/[?&]f-ec_brand=Adidas/);
    await expect(page).toHaveURL(/[?&]sortCriteria=/);
    await expect(page.getByRole('checkbox', {name: "Deselect facet value 'Adidas'"})).toBeChecked();
    await expect(
      page.getByRole('combobox', {name: 'Sort by:'}).getByRole('option', {selected: true})
    ).toHaveText('Price (Low to High)');
  });

  test('selects the facet values of the URL', async ({page}) => {
    // Fails until Headless fixes `fetchStaticState()`: it builds the built-in `context` controller after
    // restoring `searchParams`, and `setContext` resets the facets, the sort and the page of the first
    // request. The parameter manager still reports them, so the browser does not request them either.
    test.fail();

    await page.goto('/search?f-ec_brand=Adidas');

    await expect(page.getByRole('checkbox', {name: "Deselect facet value 'Adidas'"})).toBeChecked();
    await expect(page.getByRole('button', {name: 'Brand: Adidas X'})).toBeVisible();
    await expect(page).toHaveURL(/[?&]f-ec_brand=Adidas/);
  });
});
