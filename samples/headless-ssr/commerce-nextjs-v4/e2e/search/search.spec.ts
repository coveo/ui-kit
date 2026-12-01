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

  test.describe('when entering a query', () => {
    test.beforeEach(async ({search}) => {
      await search.searchBox.fill('shoes');
      await expect(search.suggestions.first()).toBeVisible();
    });

    test('should display query suggestions and instant products', async ({search}) => {
      expect(await search.suggestions.count()).toBeGreaterThan(0);
      await expect(search.instantProducts.first()).toBeVisible();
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
