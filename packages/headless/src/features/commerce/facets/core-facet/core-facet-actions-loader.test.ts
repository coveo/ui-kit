import {buildMockCommerceState} from '../../../../test/mock-commerce-state.js';
import {buildMockCommerceEngine} from '../../../../test/mock-engine-v2.js';
import {commerceFacetSetReducer as commerceFacetSet} from '../facet-set/facet-set-slice.js';
import {loadCoreFacetActions} from './core-facet-actions-loader.js';

describe('#loadCoreFacetActions', () => {
  it('adds the commerce facet set reducer to the engine', () => {
    const engine = buildMockCommerceEngine(buildMockCommerceState());

    loadCoreFacetActions(engine);

    expect(engine.addReducers).toHaveBeenCalledWith({commerceFacetSet});
  });

  it('returns only the action creators that the Commerce API acts on', () => {
    const engine = buildMockCommerceEngine(buildMockCommerceState());

    const actions = loadCoreFacetActions(engine);

    expect(Object.keys(actions).sort()).toEqual([
      'clearAllCoreFacets',
      'deleteAllCoreFacets',
      'deselectAllValuesInCoreFacet',
      'updateCoreFacetFreezeCurrentValues',
      'updateCoreFacetNumberOfValues',
    ]);
  });
});
