import {testSearch, testInsight, expect} from './fixture';
import {useCaseTestCases} from '../../../../../../playwright/utils/useCase';
import facetManagerData, {updatedFacetManagerData} from './data';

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
        const expectedClass = 'slds-m-around_xx-large';
        expect(facetManager.itemTemplateSlot).not.toBeNull();

        const facetManagerItems = await facetManager.facetManagerItems.all();
        expect(facetManagerItems.length).toBeGreaterThan(0);
        await Promise.all(
          facetManagerItems.map((item) =>
            expect(item).toContainClass(expectedClass)
          )
        );
      });
    });

    test.describe('when a search is performed after the facets were moved', () => {
      test.use({
        facetResponses: {
          responses: [facetManagerData, updatedFacetManagerData],
        },
      });

      test('should update the values of the moved facets', async ({
        facetManager,
        baseFacet,
      }) => {
        const languageValues = facetManager.getFacetValuesByFacetId('language');
        const dateValues = facetManager.getFacetValuesByFacetId('date');
        const objectTypeValues =
          facetManager.getFacetValuesByFacetId('objecttype');
        await expect(languageValues.first()).toContainText('(100)');
        await expect(dateValues.first()).toContainText('(10)');
        await expect(objectTypeValues.first()).toContainText('(50)');

        const searchResponsePromise = baseFacet.waitForSearchResponse();
        await baseFacet.performSearch();
        await searchResponsePromise;

        await expect(languageValues.first()).toContainText('(200)');
        await expect(dateValues.first()).toContainText('(110)');
        await expect(objectTypeValues.first()).toContainText('(150)');
      });
    });
  });
});
