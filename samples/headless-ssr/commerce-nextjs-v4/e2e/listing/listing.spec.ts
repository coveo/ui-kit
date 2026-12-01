import {expect, test} from '../fixtures';

test.describe('listing page', () => {
  test.beforeEach(async ({page}) => {
    await page.goto('/surf-accessories');
  });

  test('should load and display the search box', async ({search}) => {
    await expect(search.searchBox).toBeVisible();
  });

  test('should server-render the products, the facets and the results summary', async ({
    facet,
    search,
  }) => {
    await expect(search.productItems.first()).toBeVisible();
    await expect(facet.facetsSection).toBeVisible();
    await expect(search.resultSummary).toContainText(/Showing results \d+ - \d+ of \d+/);
  });

  test.describe('recommendation slots', () => {
    test('should render the requested slots from the listing static state', async ({
      recommendations,
    }) => {
      await expect(recommendations.products('popularBought').first()).toBeVisible();
      await expect(recommendations.products('popularViewed').first()).toBeVisible();
    });

    test('should keep the slots rendered once the page is hydrated', async ({
      sort,
      recommendations,
    }) => {
      await expect(sort.sortSelect).toBeEnabled();
      await expect(recommendations.products('popularBought').first()).toBeVisible();
      await expect(recommendations.products('popularViewed').first()).toBeVisible();
    });
  });

  test.describe('when entering a query', () => {
    test.beforeEach(async ({search}) => {
      await search.searchBox.fill('shoes');
      await expect(search.suggestions.first()).toBeVisible();
    });

    test('should display suggestions', async ({search}) => {
      expect(await search.suggestions.count()).toBeGreaterThan(0);
    });

    test.describe('when clicking a suggestion', () => {
      let suggestionValue: string;

      test.beforeEach(async ({search}) => {
        suggestionValue = (await search.suggestions.first().textContent()) ?? '';
        await search.suggestions.first().click();
      });

      test('should go to the search page with the suggestion as the query', async ({page}) => {
        await page.waitForURL('**/search?q=*');

        expect(new URL(page.url()).searchParams.get('q')).toBe(suggestionValue);
      });
    });

    test.describe('when clicking the search button', () => {
      test.beforeEach(async ({search}) => {
        await search.searchButton.click();
      });

      test('should go to the search page with the query', async ({page}) => {
        await page.waitForURL('**/search?q=*');

        expect(new URL(page.url()).searchParams.get('q')).toBe('shoes');
      });
    });
  });

  test.describe('when only instant products match the query', () => {
    test('should not point the search box at a missing listbox', async ({search}) => {
      await search.removeQuerySuggestions();

      await search.searchBox.fill('shoes');

      await expect(search.instantProducts.first()).toBeVisible();
      await expect(search.searchBox).toHaveAttribute('aria-expanded', 'false');
      await expect(search.searchBox).not.toHaveAttribute('aria-controls');
    });
  });

  test.describe('when changing the sort order', () => {
    test('should apply the selected sort and add it to the URL', async ({page, sort}) => {
      await expect(sort.sortSelect).toBeEnabled();
      const secondSort = await sort.sortSelect.locator('option').nth(1).textContent();

      await sort.sortSelect.selectOption({index: 1});

      await expect(sort.selectedOption).toHaveText(secondSort ?? '');
      await expect(page).toHaveURL(/[?&]sortCriteria=/);
    });
  });

  test('should show the quantity in the cart on the Add to cart button', async ({cart}) => {
    const addToCart = cart.addToCartButton.first();

    await addToCart.click();

    await expect(addToCart).toHaveText(/\(\d+\)/);
  });
});
