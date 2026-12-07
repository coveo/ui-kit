import {buildMockCommerceNumericFacetValue} from '../../../../test/mock-commerce-facet-value.js';
import {buildMockCommerceState} from '../../../../test/mock-commerce-state.js';
import {buildMockCommerceEngine} from '../../../../test/mock-engine-v2.js';
import {loadNumericFacetActions} from './numeric-facet-actions-loader.js';

describe('#loadNumericFacetActions', () => {
  const facetId = 'facet';
  const selection = buildMockCommerceNumericFacetValue({start: 0, end: 10});

  it('logs a deprecation warning once per engine when #toggleExcludeNumericFacetValue is used', () => {
    const engine = buildMockCommerceEngine(buildMockCommerceState());
    const actions = loadNumericFacetActions(engine);

    actions.toggleSelectNumericFacetValue({facetId, selection});
    actions.updateNumericFacetValues({facetId, values: [selection]});
    actions.toggleExcludeNumericFacetValue({facetId, selection});
    actions.toggleExcludeNumericFacetValue({facetId, selection});

    expect(engine.logger.warn).toHaveBeenCalledOnce();
    expect(engine.logger.warn).toHaveBeenCalledWith(
      expect.stringContaining('The commerce `toggleExcludeNumericFacetValue` action creator')
    );
  });

  it('returns the actions of the original action creator', () => {
    const engine = buildMockCommerceEngine(buildMockCommerceState());

    const action = loadNumericFacetActions(engine).toggleExcludeNumericFacetValue({
      facetId,
      selection,
    });

    expect(action.type).toBe('commerce/facets/numericFacet/toggleExcludeValue');
    expect(action.payload).toEqual({facetId, selection});
  });
});
