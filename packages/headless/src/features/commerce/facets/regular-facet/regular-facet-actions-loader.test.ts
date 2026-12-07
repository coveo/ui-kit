import {buildMockCommerceRegularFacetValue} from '../../../../test/mock-commerce-facet-value.js';
import {buildMockCommerceState} from '../../../../test/mock-commerce-state.js';
import {buildMockCommerceEngine} from '../../../../test/mock-engine-v2.js';
import {loadRegularFacetActions} from './regular-facet-actions-loader.js';

describe('#loadRegularFacetActions', () => {
  const facetId = 'facet';
  const selection = buildMockCommerceRegularFacetValue({value: 'a'});

  it('logs a deprecation warning once per engine when #toggleExcludeFacetValue is used', () => {
    const engine = buildMockCommerceEngine(buildMockCommerceState());
    const actions = loadRegularFacetActions(engine);

    actions.toggleSelectFacetValue({facetId, selection});
    actions.toggleExcludeFacetValue({facetId, selection});
    actions.toggleExcludeFacetValue({facetId, selection});

    expect(engine.logger.warn).toHaveBeenCalledOnce();
    expect(engine.logger.warn).toHaveBeenCalledWith(
      expect.stringContaining('The commerce `toggleExcludeFacetValue` action creator')
    );
  });

  it('returns the actions of the original action creator', () => {
    const engine = buildMockCommerceEngine(buildMockCommerceState());

    const action = loadRegularFacetActions(engine).toggleExcludeFacetValue({facetId, selection});

    expect(action.type).toBe('commerce/facets/regularFacet/toggleExcludeValue');
    expect(action.payload).toEqual({facetId, selection});
  });
});
