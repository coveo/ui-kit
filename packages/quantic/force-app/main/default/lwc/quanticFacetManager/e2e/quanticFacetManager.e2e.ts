import {testSearch, testInsight, expect} from './fixture';
import {useCaseTestCases} from '../../../../../../playwright/utils/useCase';

const fixtures = {
  search: testSearch,
  insight: testInsight,
};

const exampleFacetsOrder = ['objecttype', 'date', 'language'];

/**
 * Filters out any facetId which contains a filter input "_input" because they are not displayed in the facet manager.
 */
function filterInputFacets(facets: any): string[] {
  return facets
    .map((facet: any) => facet.facetId)
    .filter((id: string) => !/_input$/.test(id));
}

useCaseTestCases.forEach((useCase) => {
  let test = fixtures[useCase.value];

  test.describe(`quantic facet manager ${useCase.label}`, () => {
    test('should load facets in the same order as in the initial search response', async ({
      facetManager,
      baseFacet,
    }) => {
      const searchResponsePromise = baseFacet.waitForSearchResponse();
      await baseFacet.performSearch();

      const searchResponse = await searchResponsePromise;
      const {facets} = await searchResponse.json();
      expect(facets).not.toBeNull();

      const filteredIds = filterInputFacets(facets);

      await Promise.all(
        filteredIds.map((facetId, index) =>
          expect(
            facetManager.getFacetManagerItemByIndex(index)
          ).toHaveAttribute('data-facet-id', facetId)
        )
      );
    });

    test.describe('when the facets are reordered', () => {
      test('should load facets in the reordered order', async ({
        facetManager,
        baseFacet,
      }) => {
        await baseFacet.mockSearchFacetOrder(exampleFacetsOrder);
        const searchResponsePromise = baseFacet.waitForSearchResponse();
        await baseFacet.performSearch();

        const searchResponse = await searchResponsePromise;
        const {facets} = await searchResponse.json();
        expect(facets).not.toBeNull();

        await Promise.all(
          exampleFacetsOrder.map((facetId, index) =>
            expect(
              facetManager.getFacetManagerItemByIndex(index)
            ).toHaveAttribute('data-facet-id', facetId)
          )
        );
      });
    });

    test.describe('when an itemTemplate slot is provided', () => {
      test('should customize the element that wraps each facet according to the itemTemplate slot', async ({
        facetManager,
      }) => {
        const expectedClassPattern = /\bslds-m-around_xx-large\b/;
        expect(facetManager.itemTemplateSlot).not.toBeNull();

        await expect(facetManager.facetManagerItems.first()).toBeVisible();
        const facetManagerItems = await facetManager.facetManagerItems.all();
        await Promise.all(
          facetManagerItems.map((item) =>
            expect(item).toHaveClass(expectedClassPattern)
          )
        );
      });
    });
  });
});
