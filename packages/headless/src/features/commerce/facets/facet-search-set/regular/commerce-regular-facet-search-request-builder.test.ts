import type {MockInstance} from 'vitest';
import type {CommerceFacetSearchRequest} from '../../../../../api/commerce/facet-search/facet-search-request.js';
import type {NavigatorContext} from '../../../../../app/navigator-context-provider.js';
import * as Actions from '../../../../../features/commerce/common/filterable-commerce-api-request-builder.js';
import type {CommerceAppState} from '../../../../../state/commerce-app-state.js';
import {buildMockCommerceFacetRequest} from '../../../../../test/mock-commerce-facet-request.js';
import {buildMockCommerceFacetSlice} from '../../../../../test/mock-commerce-facet-slice.js';
import {buildMockCommerceState} from '../../../../../test/mock-commerce-state.js';
import {buildMockFacetSearch} from '../../../../../test/mock-facet-search.js';
import {buildMockFacetSearchRequestOptions} from '../../../../../test/mock-facet-search-request-options.js';
import {buildMockNavigatorContextProvider} from '../../../../../test/mock-navigator-context-provider.js';
import {getFacetIdWithCommerceFieldSuggestionNamespace} from '../commerce-facet-search-actions.js';
import {buildFacetSearchRequest} from './commerce-regular-facet-search-request-builder.js';

describe('#buildFacetSearchRequest', () => {
  let state: CommerceAppState;
  let navigatorContext: NavigatorContext;
  let facetId: string;
  let query: string;
  let numberOfValues: number;
  let buildFilterableCommerceAPIRequestMock: MockInstance;

  beforeEach(() => {
    vi.clearAllMocks();

    facetId = '1';
    query = 'test';
    numberOfValues = 5;
    state = buildMockCommerceState();
    state.commerceQuery.query = query;
    state.facetSearchSet[facetId] = buildMockFacetSearch({
      options: {...buildMockFacetSearchRequestOptions(), query, numberOfValues},
    });

    buildFilterableCommerceAPIRequestMock = vi.spyOn(Actions, 'buildFilterableCommerceAPIRequest');

    navigatorContext = buildMockNavigatorContextProvider()();
  });

  it('returned object has a #facetId property whose value is the passed facet ID argument', () => {
    const request = buildFacetSearchRequest(facetId, state, false, navigatorContext);

    expect(request.facetId).toBe(facetId);
  });

  describe('returned object #field property', () => {
    it('when the facet is in the facet set, is the field of the facet', () => {
      state.commerceFacetSet[facetId] = buildMockCommerceFacetSlice({
        request: buildMockCommerceFacetRequest({facetId, field: 'ec_brand'}),
      });

      const request = buildFacetSearchRequest(facetId, state, false, navigatorContext);

      expect(request.field).toBe('ec_brand');
    });

    it('when the facet is a field suggestions facet, is the field of that facet', () => {
      const namespacedFacetId = getFacetIdWithCommerceFieldSuggestionNamespace(facetId);
      state.facetSearchSet[namespacedFacetId] = state.facetSearchSet[facetId];
      state.fieldSuggestionsOrder = [
        {facetId, field: 'ec_brand', displayName: 'Brand', type: 'regular'},
      ];

      const request = buildFacetSearchRequest(namespacedFacetId, state, true, navigatorContext);

      expect(request.field).toBe('ec_brand');
    });

    it('when the facet field is unknown, is the facet ID', () => {
      const request = buildFacetSearchRequest(facetId, state, false, navigatorContext);

      expect(request.field).toBe(facetId);
    });

    it('when the field of a field suggestions facet is unknown, is the facet ID without its namespace', () => {
      const namespacedFacetId = getFacetIdWithCommerceFieldSuggestionNamespace(facetId);
      state.facetSearchSet[namespacedFacetId] = state.facetSearchSet[facetId];

      const request = buildFacetSearchRequest(namespacedFacetId, state, true, navigatorContext);

      expect(request.field).toBe(facetId);
    });
  });

  describe('when not building a field suggestion request', () => {
    let request: CommerceFacetSearchRequest;

    beforeEach(() => {
      request = buildFacetSearchRequest(facetId, state, false, navigatorContext);
    });

    it('returned object has a #facetQuery property whose value is the facet query from state between wildcard characters', () => {
      expect(request.facetQuery).toBe(`*${state.facetSearchSet[facetId].options.query}*`);
    });

    it('returned request includes all properties returned by #buildFilterableCommerceAPIRequest', () => {
      expect(request).toEqual({
        ...buildFilterableCommerceAPIRequestMock.mock.results[0].value,
        facetId,
        field: facetId,
        facetQuery: `*${query}*`,
        query,
        numberOfValues,
      });
    });
  });

  describe('when building a field suggestion request', () => {
    let request: CommerceFacetSearchRequest;
    beforeEach(() => {
      request = buildFacetSearchRequest(facetId, state, true, navigatorContext);
    });

    it('returned object has a #facetQuery property whose value is the wildcard character', () => {
      expect(request.facetQuery).toBe('*');
    });

    it('returned request includes all properties returned by #buildFilterableCommerceAPIRequest except the #facets, #page, and #sort properties', () => {
      const {
        facets: _facets,
        page: _page,
        sort: _sort,
        ...expectedBaseRequest
      } = buildFilterableCommerceAPIRequestMock.mock.results[0].value;

      expect(request).toEqual({
        ...expectedBaseRequest,
        facetId,
        field: facetId,
        facetQuery: '*',
        query,
        numberOfValues,
      });
    });
  });
});
