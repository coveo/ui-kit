import {CommerceAPIClient} from '../../../../api/commerce/commerce-api-client.js';
import type {SearchCommerceSuccessResponse} from '../../../../api/commerce/search/response.js';
import {
  buildCommerceEngine,
  type CommerceEngine,
} from '../../../../app/commerce-engine/commerce-engine.js';

import {toggleSelectFacetValue} from '../../../../features/commerce/facets/regular-facet/regular-facet-actions.js';
import {updateQuery} from '../../../../features/commerce/query/query-actions.js';
import {selectQuerySuggestion} from '../../../../features/commerce/query-suggest/query-suggest-actions.js';
import {executeSearch} from '../../../../features/commerce/search/search-actions.js';
import {buildMockCommerceRegularFacetValue} from '../../../../test/mock-commerce-facet-value.js';
import {buildContext} from '../../context/headless-context.js';
import {buildSearch} from '../../search/headless-search.js';

import {buildSampleCommerceEngineConfiguration} from '../../../../app/commerce-engine/commerce-engine-configuration.js';
import {testSampleCredentials} from '../../../../test/sample-credentials.js';
describe('url manager with excludeDefaultParameters', () => {
  let engine: CommerceEngine;

  beforeEach(() => {
    const configuration = buildSampleCommerceEngineConfiguration(testSampleCredentials);
    engine = buildCommerceEngine({
      configuration: {
        ...configuration,
        analytics: {...configuration.analytics, enabled: false},
      },
    });
  });

  it('keeps only the query in the fragment after a context change', () => {
    const urlManager = buildSearch(engine).urlManager({
      initialState: {fragment: ''},
      excludeDefaultParameters: true,
    });

    engine.dispatch(
      toggleSelectFacetValue({
        facetId: 'brand',
        selection: buildMockCommerceRegularFacetValue({value: 'acme'}),
      })
    );
    engine.dispatch(updateQuery({query: 'shoes'}));
    expect(urlManager.state.fragment).toBe('f-brand=acme&q=shoes');

    buildContext(engine).setCurrency('EUR');

    expect(urlManager.state.fragment).toBe('q=shoes');
  });

  it('holds the selected query suggestion in the fragment after a search', async () => {
    vi.spyOn(CommerceAPIClient.prototype, 'search').mockResolvedValue({
      success: {
        responseId: 'response-id',
        products: [],
        results: [],
        facets: [],
        triggers: [],
        sort: {appliedSort: {sortCriteria: 'relevance'}, availableSorts: []},
        pagination: {page: 0, perPage: 10, totalEntries: 0, totalPages: 0},
      } as unknown as SearchCommerceSuccessResponse,
    });
    const search = buildSearch(engine);
    const urlManager = search.urlManager({
      initialState: {fragment: 'q=shoes'},
      excludeDefaultParameters: true,
    });
    search.executeFirstSearch();
    await vi.waitFor(() => expect(search.state.isLoading).toBe(false));
    expect(urlManager.state.fragment).toBe('q=shoes');

    engine.dispatch(selectQuerySuggestion({id: 'search-box', expression: 'boots'}));
    await engine.dispatch(executeSearch());

    expect(urlManager.state.fragment).toBe('q=boots');
  });
});
