import {testSearch, testInsight, expect} from './fixture';
import {useCaseTestCases} from '../../../../../../playwright/utils/useCase';
import facetManagerData, {
  reorderFacetManagerData,
  updatedFacetManagerData,
} from './data';
import {
  insightSearchRequestRegex,
  searchRequestRegex,
} from '../../../../../../playwright/utils/requests';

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

const searchRequestRegexByUseCase = {
  search: searchRequestRegex,
  insight: insightSearchRequestRegex,
};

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

    // From LWC API version 61, moving a component in the DOM runs its
    // disconnectedCallback and connectedCallback again. The facet manager
    // moves the facets with appendChild, so each facet is disconnected and
    // reconnected every time the order changes.
    test.describe('when the facets are moved several times', () => {
      test.use({
        facetResponses: {
          responses: [
            facetManagerData,
            ...successiveFacetsOrders.map(reorderFacetManagerData),
          ],
        },
      });

      test('should keep the facets working without errors or duplicate searches', async ({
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

        const useCaseSearchRequestRegex =
          searchRequestRegexByUseCase[useCase.value];
        const searchRequests: Array<Record<string, any>> = [];
        page.on('request', (request) => {
          if (useCaseSearchRequestRegex.test(request.url())) {
            searchRequests.push(request.postDataJSON());
          }
        });

        const searchResponsePromise = baseFacet.waitForSearchResponse();
        await facetManager.getFacetValuesByFacetId('language').first().click();
        await searchResponsePromise;
        // Leaves time for a duplicate request from a facet that subscribed twice.
        await page.waitForTimeout(1000);

        expect(searchRequests).toHaveLength(1);
        const languageFacetRequest = searchRequests[0].facets.find(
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
