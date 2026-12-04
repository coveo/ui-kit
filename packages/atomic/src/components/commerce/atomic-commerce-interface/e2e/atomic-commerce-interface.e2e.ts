import {expect, test} from './fixture';

const testCases = [
  {mode: 'product-listing', story: 'with-product-list', facetBrand: 'NRS'},
  {mode: 'search', story: 'with-search', facetBrand: 'Nike'},
] as const;

testCases.forEach(({mode, story, facetBrand}) => {
  test.describe(`atomic-commerce-interface (${mode} mode)`, () => {
    test('should render products', async ({commerceInterface}) => {
      await commerceInterface.load({story});
      await expect(
        commerceInterface.productList().locator('atomic-product-section-name').first()
      ).toBeVisible();
    });

    test('should set language when provided', async ({commerceInterface}) => {
      await commerceInterface.load({
        story,
        args: {language: 'fr'},
      });
      await commerceInterface.searchBox().waitFor({state: 'visible'});
      await expect(commerceInterface.searchBox().getByPlaceholder('Recherche')).toBeVisible();
    });

    test('should reflect state in URL when facet selected', async ({page, commerceInterface}) => {
      await commerceInterface.load({story});
      const facetValueLabel = commerceInterface.getFacetValue(facetBrand);

      await facetValueLabel.click();

      await page.waitForURL(`**/iframe.html?id=atomic-commerce-interface--${story}*`);

      await expect(page).toHaveURL(new RegExp(facetBrand));
    });

    test('should not reflect the default page size and sort in the URL', async ({
      page,
      commerceInterface,
    }) => {
      await commerceInterface.load({story});
      await expect(
        commerceInterface.productList().locator('atomic-product-section-name').first()
      ).toBeVisible();

      expect(new URL(page.url()).hash).toBe('');
    });

    test('should restore the page size and sort from the URL', async ({
      page,
      commerceInterface,
    }) => {
      const request = page.waitForRequest(
        (request) =>
          request.method() === 'POST' &&
          request.postDataJSON()?.perPage === 12 &&
          request.postDataJSON()?.sort?.sortCriteria === 'fields'
      );
      await page.goto(
        `./iframe.html?id=atomic-commerce-interface--${story}#perPage=12&sortCriteria=ec_price%20asc`
      );
      await request;
      await expect(
        commerceInterface.productList().locator('atomic-product-section-name').first()
      ).toBeVisible();

      await expect(page).toHaveURL(/perPage=12&sortCriteria=ec_price%20asc/);
    });
  });
});
