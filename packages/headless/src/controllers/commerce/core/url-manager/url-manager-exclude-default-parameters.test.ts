import {
  buildCommerceEngine,
  type CommerceEngine,
} from '../../../../app/commerce-engine/commerce-engine.js';
import {getSampleCommerceEngineConfiguration} from '../../../../app/commerce-engine/commerce-engine-configuration.js';
import {toggleSelectFacetValue} from '../../../../features/commerce/facets/regular-facet/regular-facet-actions.js';
import {updateQuery} from '../../../../features/commerce/query/query-actions.js';
import {buildMockCommerceRegularFacetValue} from '../../../../test/mock-commerce-facet-value.js';
import {buildContext} from '../../context/headless-context.js';
import {buildSearch} from '../../search/headless-search.js';

describe('url manager with excludeDefaultParameters', () => {
  let engine: CommerceEngine;

  beforeEach(() => {
    const configuration = getSampleCommerceEngineConfiguration();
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
});
