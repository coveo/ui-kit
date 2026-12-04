import {SchemaValidationError} from '@coveo/bueno';
import {
  type Parameters,
  restoreDefaultParameters,
} from '../../../../features/commerce/parameters/parameters-actions.js';
import {parametersDefinition} from '../../../../features/commerce/parameters/parameters-schema.js';
import {parametersReducer as commerceParameters} from '../../../../features/commerce/parameters/parameters-slice.js';
import {
  buildFieldsSortCriterion,
  buildRelevanceSortCriterion,
  SortDirection,
} from '../../../../features/commerce/sort/sort.js';
import {buildMockCommerceState} from '../../../../test/mock-commerce-state.js';
import {
  buildMockCommerceEngine,
  type MockedCommerceEngine,
} from '../../../../test/mock-engine-v2.js';
import {
  buildCoreParameterManager,
  type CoreParameterManagerProps,
  type ParameterManager,
} from './headless-core-parameter-manager.js';

describe('parameter manager', () => {
  let engine: MockedCommerceEngine;
  let parameterManager: ParameterManager<Parameters>;
  const mockRestoreActionCreator = vi.fn();
  const mockFetchProductsActionCreator = vi.fn();

  const configuredSort = buildFieldsSortCriterion([
    {name: 'ec_price', direction: SortDirection.Ascending},
  ]);

  function initParameterManager(
    commerceParameters: Parameters = {},
    props: Partial<CoreParameterManagerProps<Parameters>> = {}
  ) {
    const state = buildMockCommerceState();
    state.commercePagination.principal.perPage = 24;
    state.commerceSort.appliedSort = configuredSort;
    engine = buildMockCommerceEngine({...state, commerceParameters});
    parameterManager = buildCoreParameterManager(engine, {
      parametersDefinition,
      restoreActionCreator: mockRestoreActionCreator,
      fetchProductsActionCreator: mockFetchProductsActionCreator,
      ...props,
    });
  }

  beforeEach(() => {
    vi.resetAllMocks();
    initParameterManager();
  });

  it('loads the commerceParameters reducer', () => {
    expect(engine.addReducers).toHaveBeenCalledWith({commerceParameters});
  });

  describe('when an initial state is provided', () => {
    it('validates it against the schema', () => {
      expect(() => initParameterManager({}, {initialState: {parameters: {page: -1}}})).toThrow(
        SchemaValidationError
      );
    });

    it('dispatches #restoreActionCreator with the initial parameters', () => {
      initParameterManager({}, {initialState: {parameters: {page: 2}}});

      expect(mockRestoreActionCreator).toHaveBeenCalledWith({page: 2});
    });

    it('dispatches #restoreDefaultParameters with the page size and sort in effect when it was built', () => {
      initParameterManager({}, {initialState: {parameters: {page: 2}}});

      expect(engine.dispatch).toHaveBeenCalledWith(
        restoreDefaultParameters({perPage: 24, sortCriteria: configuredSort})
      );
    });
  });

  it('when no initial state is provided, does not dispatch #restoreActionCreator', () => {
    expect(mockRestoreActionCreator).not.toHaveBeenCalled();
  });

  it('#state.parameters is the commerceParameters slice', () => {
    const parameters: Parameters = {
      page: 1,
      f: {size: ['small']},
      sortCriteria: buildRelevanceSortCriterion(),
    };
    initParameterManager(parameters);

    expect(parameterManager.state.parameters).toEqual(parameters);
  });

  describe('#synchronize', () => {
    function expectNoDispatch() {
      expect(mockRestoreActionCreator).not.toHaveBeenCalled();
      expect(mockFetchProductsActionCreator).not.toHaveBeenCalled();
    }

    function expectRestoreAndFetch(parameters: Parameters) {
      expect(mockRestoreActionCreator).toHaveBeenCalledWith(parameters);
      expect(mockFetchProductsActionCreator).toHaveBeenCalled();
    }

    const priceAscending = {name: 'ec_price', direction: SortDirection.Ascending};
    const nameDescending = {name: 'ec_name', direction: SortDirection.Descending};
    const range = (start: number, end: number) => ({
      start,
      end,
      endInclusive: false,
      state: 'selected' as const,
    });

    it.each<{name: string; slice: Parameters; incoming: Parameters}>([
      {name: 'identical', slice: {page: 2}, incoming: {page: 2}},
      {
        name: 'equal once keys set to undefined are ignored',
        slice: {page: 2, perPage: undefined, cf: undefined},
        incoming: {page: 2},
      },
      {
        name: 'equal with regular facet values in another order',
        slice: {f: {size: ['small', 'large']}},
        incoming: {f: {size: ['large', 'small']}},
      },
      {
        name: 'equal with numeric ranges in another order',
        slice: {nf: {price: [range(0, 10), range(10, 20)]}, mnf: {weight: [range(1, 2)]}},
        incoming: {nf: {price: [range(10, 20), range(0, 10)]}, mnf: {weight: [range(1, 2)]}},
      },
      {
        name: 'equal once sort display names and field name case are ignored',
        slice: {
          sortCriteria: buildFieldsSortCriterion([
            {name: 'ec_Price', direction: SortDirection.Ascending, displayName: 'Price'},
          ]),
        },
        incoming: {sortCriteria: buildFieldsSortCriterion([priceAscending])},
      },
    ])('when the parameters are $name, dispatches nothing', ({slice, incoming}) => {
      initParameterManager(slice);

      parameterManager.synchronize(incoming);

      expectNoDispatch();
    });

    describe('when restoring', () => {
      it('dispatches #restoreDefaultParameters with the page size and sort the parameters leave out', () => {
        parameterManager.synchronize({page: 1});

        expect(engine.dispatch).toHaveBeenCalledWith(
          restoreDefaultParameters({perPage: 24, sortCriteria: configuredSort})
        );
      });

      it('leaves out of #restoreDefaultParameters the page size and sort the parameters carry', () => {
        parameterManager.synchronize({
          perPage: 12,
          sortCriteria: buildRelevanceSortCriterion(),
        });

        expect(engine.dispatch).toHaveBeenCalledWith(restoreDefaultParameters({}));
      });
    });

    it.each<{name: string; slice: Parameters; incoming: Parameters}>([
      {name: 'empty', slice: {}, incoming: {}},
      {name: 'different', slice: {page: 2}, incoming: {perPage: 5}},
      {
        name: 'a different range',
        slice: {nf: {price: [range(0, 10)]}},
        incoming: {nf: {price: [range(0, 20)]}},
      },
      {
        name: 'a reordered category path',
        slice: {cf: {category: ['shoes', 'running']}},
        incoming: {cf: {category: ['running', 'shoes']}},
      },
      {
        name: 'reordered sort fields',
        slice: {sortCriteria: buildFieldsSortCriterion([priceAscending, nameDescending])},
        incoming: {sortCriteria: buildFieldsSortCriterion([nameDescending, priceAscending])},
      },
    ])('when the parameters are $name, restores them and fetches', ({slice, incoming}) => {
      initParameterManager(slice);

      parameterManager.synchronize(incoming);

      expectRestoreAndFetch(incoming);
    });
  });
});
