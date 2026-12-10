import type {Mock} from 'vitest';
import type {CommerceFacetSearchAPIClient} from '../../../../api/commerce/commerce-api-client.js';
import type {ClientThunkExtraArguments} from '../../../../app/thunk-extra-arguments.js';
import type {CommerceAppState} from '../../../../state/commerce-app-state.js';
import {buildMockCategoryFacetSearch} from '../../../../test/mock-category-facet-search.js';
import {buildMockCommerceFacetRequest} from '../../../../test/mock-commerce-facet-request.js';
import {buildMockCommerceFacetSlice} from '../../../../test/mock-commerce-facet-slice.js';
import {buildMockCommerceState} from '../../../../test/mock-commerce-state.js';
import {buildMockFacetSearch} from '../../../../test/mock-facet-search.js';
import {buildMockNavigatorContextProvider} from '../../../../test/mock-navigator-context-provider.js';
import {executeCommerceFacetSearch} from './commerce-facet-search-actions.js';

describe('#executeCommerceFacetSearch', () => {
  let state: CommerceAppState;
  let facetSearch: Mock;

  beforeEach(() => {
    state = buildMockCommerceState();
    facetSearch = vi.fn().mockResolvedValue({success: {values: [], moreValuesAvailable: false}});
  });

  const executeFacetSearch = (facetId: string) =>
    executeCommerceFacetSearch({facetId, facetSearchType: 'SEARCH'})(vi.fn(), () => state, {
      apiClient: {facetSearch},
      validatePayload: vi.fn(),
      navigatorContext: buildMockNavigatorContextProvider()(),
    } as unknown as ClientThunkExtraArguments<CommerceFacetSearchAPIClient>);

  describe('for a regular facet', () => {
    const facetId = 'brand';

    beforeEach(() => {
      state.facetSearchSet[facetId] = buildMockFacetSearch();
    });

    it('when the facet is in the state, sends a regular facet search with its field', async () => {
      state.commerceFacetSet[facetId] = buildMockCommerceFacetSlice({
        request: buildMockCommerceFacetRequest({facetId, field: 'ec_brand', type: 'regular'}),
      });

      const action = await executeFacetSearch(facetId);

      expect(action.type).toBe(executeCommerceFacetSearch.fulfilled.type);
      expect(facetSearch.mock.calls[0][0]).toMatchObject({field: 'ec_brand'});
      expect(facetSearch.mock.calls[0][0]).not.toHaveProperty('ignorePaths');
    });

    it('when the facet has left the state, sends a regular facet search with the facet ID as field', async () => {
      const action = await executeFacetSearch(facetId);

      expect(action.type).toBe(executeCommerceFacetSearch.fulfilled.type);
      expect(facetSearch.mock.calls[0][0]).toMatchObject({field: facetId});
      expect(facetSearch.mock.calls[0][0]).not.toHaveProperty('ignorePaths');
    });
  });

  describe('for a category facet', () => {
    const facetId = 'category';

    beforeEach(() => {
      state.categoryFacetSearchSet[facetId] = buildMockCategoryFacetSearch();
    });

    it('when the facet is in the state, sends a category facet search with its field', async () => {
      state.commerceFacetSet[facetId] = buildMockCommerceFacetSlice({
        request: buildMockCommerceFacetRequest({
          facetId,
          field: 'ec_category',
          type: 'hierarchical',
        }),
      });

      const action = await executeFacetSearch(facetId);

      expect(action.type).toBe(executeCommerceFacetSearch.fulfilled.type);
      expect(facetSearch.mock.calls[0][0]).toMatchObject({field: 'ec_category', ignorePaths: []});
    });

    it('when the facet has left the state, sends a category facet search with the facet ID as field', async () => {
      const action = await executeFacetSearch(facetId);

      expect(action.type).toBe(executeCommerceFacetSearch.fulfilled.type);
      expect(facetSearch.mock.calls[0][0]).toMatchObject({field: facetId, ignorePaths: []});
    });

    it('when the facet has left the state and both search sets hold it, sends a category facet search', async () => {
      state.facetSearchSet[facetId] = buildMockFacetSearch();

      const action = await executeFacetSearch(facetId);

      expect(action.type).toBe(executeCommerceFacetSearch.fulfilled.type);
      expect(facetSearch.mock.calls[0][0]).toMatchObject({field: facetId, ignorePaths: []});
    });
  });
});
