import {testSearch, testInsight, expect} from './fixture';
import {useCaseTestCases} from '../../../../../../playwright/utils/useCase';
import facetManagerData, {
  reorderFacetManagerData,
  updatedFacetManagerData,
} from './data';

const fixtures = {
  search: testSearch,
  insight: testInsight,
};

const exampleFacetsOrder = ['objecttype', 'date', 'language'];

const successiveFacetsOrders = [
  ['objecttype', 'date', 'language'],
  ['date', 'language', 'objecttype'],
  ['language', 'objecttype', 'date'],
];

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

    // Checks that repeated facet manager moves still work at API version 65.0.
    // On the Aura example sites, a move does not stop the facets from
    // updating, so this test also passes without the reconnect fix. The
    // quanticFacet Jest tests cover the disconnect and reconnect itself.
    test.describe('when the facets are moved several times', () => {
      test.use({
        facetResponses: {
          responses: [
            facetManagerData,
            ...successiveFacetsOrders.map(reorderFacetManagerData),
          ],
        },
      });

      test('should keep the facets working without errors', async ({
        facetManager,
        baseFacet,
        page,
      }) => {
        const pageErrors: Error[] = [];
        page.on('pageerror', (error) => pageErrors.push(error));

        const searchAndExpectFacetOrder = async (): Promise<string> => {
          const searchResponsePromise = baseFacet.waitForSearchResponse();
          await baseFacet.performSearch();
          const {facets} = await (await searchResponsePromise).json();
          const order = filterInputFacets(facets);
          await Promise.all(
            order.flatMap((facetId, index) => [
              expect(
                facetManager.getFacetManagerItemByIndex(index)
              ).toHaveAttribute('data-facet-id', facetId),
              expect(
                facetManager.getFacetValuesByFacetId(facetId).first()
              ).toBeVisible(),
            ])
          );
          return order.join();
        };

        const seenOrders = new Set([
          await searchAndExpectFacetOrder(),
          await searchAndExpectFacetOrder(),
          await searchAndExpectFacetOrder(),
        ]);
        expect(seenOrders.size).toBeGreaterThan(1);

        const searchResponsePromise = baseFacet.waitForSearchResponse();
        await facetManager.getFacetValuesByFacetId('language').first().click();
        const searchRequest = (await searchResponsePromise)
          .request()
          .postDataJSON();

        const languageFacetRequest = searchRequest.facets.find(
          (facet: {facetId: string}) => facet.facetId === 'language'
        );
        expect(languageFacetRequest.currentValues).toContainEqual(
          expect.objectContaining({value: 'English', state: 'selected'})
        );
        expect(pageErrors).toEqual([]);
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
