import {expect, test} from '../fixtures';

test.describe('search page', () => {
  test.beforeEach(async ({page}) => {
    await page.goto('/search');
  });

  test('should load and display the search box', async ({search}) => {
    await expect(search.searchBox).toBeVisible();
  });

  test('should server-render the products and the results summary', async ({search}) => {
    await expect(search.productItems.first()).toBeVisible();
    await expect(search.resultSummary).toContainText(/Showing results \d+ - \d+ of \d+/);
  });

  test('should count the other variants of a product that have no thumbnail', async ({search}) => {
    // Chino khakis is one of 8 products in its group: 5 of the 7 others get a thumbnail.
    await expect(search.productItems.filter({hasText: 'Chino khakis'})).toContainText('and 2 more');
  });

  test.describe('when entering a query', () => {
    test.beforeEach(async ({search}) => {
      await search.searchBox.fill('shoes');
      await expect(search.suggestions.first()).toBeVisible();
    });

    test('should display query suggestions and instant products', async ({search}) => {
      expect(await search.suggestions.count()).toBeGreaterThan(0);
      await expect(search.instantProducts.first()).toBeVisible();
    });

    test('should show the promotional price of an instant product', async ({search}) => {
      // The third instant product costs $315.00, or $284.00 on promotion.
      await expect(search.instantProducts.nth(2)).toContainText('$284.00');
    });

    test.describe('when clicking a suggestion', () => {
      let suggestionValue: string;

      test.beforeEach(async ({search}) => {
        suggestionValue = (await search.suggestions.first().textContent()) ?? '';
        await search.suggestions.first().click();
      });

      test('should search for the suggestion', async ({page, search}) => {
        await expect(search.searchBox).toHaveValue(suggestionValue);
        await expect(search.resultSummary).toContainText(`for ${suggestionValue}`);
        expect(new URL(page.url()).searchParams.get('q')).toBe(suggestionValue);
      });
    });

    test.describe('when pressing Enter', () => {
      test('should search for the query', async ({page, search}) => {
        await search.searchBox.press('Enter');

        await expect(search.resultSummary).toContainText('for shoes');
        await expect(page).toHaveURL(/[?&]q=shoes/);
      });
    });

    test.describe('when pressing Escape, then ArrowUp and Enter', () => {
      test('should search for the query, not a hidden suggestion', async ({page, search}) => {
        await search.searchBox.press('Escape');
        await expect(search.suggestions.first()).toBeHidden();
        await search.searchBox.press('ArrowUp');
        await search.searchBox.press('Enter');

        await expect(search.resultSummary).toContainText('for shoes');
        await expect(page).toHaveURL(/[?&]q=shoes/);
      });
    });

    test.describe('when clicking the search button', () => {
      test('should search for the query', async ({page, search}) => {
        await search.searchButton.click();

        await expect(search.resultSummary).toContainText('for shoes');
        await expect(page).toHaveURL(/[?&]q=shoes/);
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

  test.describe('when selecting the second page', () => {
    test('should show that page and add it to the URL', async ({page, search}) => {
      const secondPage = page.getByRole('radio', {name: '2', exact: true});
      await expect(secondPage).toBeEnabled();

      await page.locator('.SelectPage', {hasText: /^2$/}).click();

      // The page size is 15, so the second page starts with the 16th product.
      await expect(search.resultSummary).toContainText('Showing results 16 - ');
      await expect(secondPage).toBeChecked();
      await expect(page).toHaveURL(/[?&]page=1/);
    });
  });

  test.describe('facets', () => {
    test('should display the facets', async ({facet}) => {
      await expect(facet.facetsSection).toBeVisible();
      await expect(facet.firstRegularFacetValue).toBeVisible();
    });

    test.describe('when a facet value is selected', () => {
      test.beforeEach(async ({facet}) => {
        await facet.firstRegularFacetValue.click();
      });

      test('should be checked and show its breadcrumb', async ({facet}) => {
        await expect(facet.firstRegularFacetValue).toBeChecked();
        await expect(facet.breadcrumbs).toBeVisible();
      });

      test('should add the selection to the URL', async ({page}) => {
        await expect(page).toHaveURL(/[?&]f-/);
      });
    });
  });
});
