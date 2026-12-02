import type {UnknownAction} from '@reduxjs/toolkit';
import {
  defaultNodeJSNavigatorContextProvider,
  type NavigatorContext,
} from '../../../app/navigator-context-provider.js';
import type {CommerceAppState} from '../../../state/commerce-app-state.js';
import {buildMockCategoryFacetSearch} from '../../../test/mock-category-facet-search.js';
import {buildMockCategoryFacetSearchResult} from '../../../test/mock-category-facet-search-result.js';
import {buildMockPaginatedCommerceAPIRequest} from '../../../test/mock-commerce-api-request.js';
import {buildMockCommerceFacetRequest} from '../../../test/mock-commerce-facet-request.js';
import {
  buildMockCategoryFacetResponse,
  buildMockCommerceRegularFacetResponse,
} from '../../../test/mock-commerce-facet-response.js';
import {buildMockCommerceFacetSlice} from '../../../test/mock-commerce-facet-slice.js';
import {
  buildMockCategoryFacetValue,
  buildMockCommerceNumericFacetValue,
  buildMockCommerceRegularFacetValue,
} from '../../../test/mock-commerce-facet-value.js';
import {buildSearchResponse} from '../../../test/mock-commerce-search.js';
import {buildMockCommerceState} from '../../../test/mock-commerce-state.js';
import {buildMockFacetSearch} from '../../../test/mock-facet-search.js';
import {selectCategoryFacetSearchResult} from '../../facets/facet-search-set/category/category-facet-search-actions.js';
import {getConfigurationInitialState} from '../configuration/configuration-state.js';
import {getCartInitialState} from '../context/cart/cart-state.js';
import {getContextInitialState} from '../context/context-state.js';
import {updateCategoryFacetNumberOfValues} from '../facets/category-facet/category-facet-actions.js';
import {clearAllCoreFacets} from '../facets/core-facet/core-facet-actions.js';
import {commerceFacetOrderReducer} from '../facets/facet-order/commerce-facet-order-slice.js';
import {buildCategoryFacetSearchRequest} from '../facets/facet-search-set/category/commerce-category-facet-search-request-builder.js';
import {buildFacetSearchRequest} from '../facets/facet-search-set/regular/commerce-regular-facet-search-request-builder.js';
import {commerceFacetSetReducer} from '../facets/facet-set/facet-set-slice.js';
import {
  type CommerceFacetSlice,
  getCommerceFacetSetInitialState,
} from '../facets/facet-set/facet-set-state.js';
import type {
  AnyFacetRequest,
  CategoryFacetRequest,
  CategoryFacetValueRequest,
} from '../facets/facet-set/interfaces/request.js';
import {getCommercePaginationInitialState} from '../pagination/pagination-state.js';
import {restoreProductListingParameters} from '../product-listing-parameters/product-listing-parameters-actions.js';
import {executeSearch} from '../search/search-actions.js';
import {restoreSearchParameters} from '../search-parameters/search-parameters-actions.js';
import {SortBy, type SortCriterion, SortDirection} from '../sort/sort.js';
import {getCommerceSortInitialState} from '../sort/sort-state.js';
import {
  buildFilterableCommerceAPIRequest,
  type StateNeededForFilterableCommerceAPIRequest,
} from './filterable-commerce-api-request-builder.js';
import {buildPaginatedCommerceAPIRequest} from './paginated-commerce-api-request-builder.js';

vi.mock('./paginated-commerce-api-request-builder.js');

const idleCategory = (
  value: string,
  children: CategoryFacetValueRequest[] = []
): CategoryFacetValueRequest => ({value, state: 'idle', children});

const selectedCategory = (value: string): CategoryFacetValueRequest => ({
  value,
  state: 'selected',
  children: [],
});

const buildCategoryFacetSlice = (config: Partial<CategoryFacetRequest>): CommerceFacetSlice => {
  const request: CategoryFacetRequest = {
    facetId: '',
    field: '',
    type: 'hierarchical',
    delimitingCharacter: '|',
    isFieldExpanded: false,
    preventAutoSelect: false,
    values: [],
    ...config,
  };

  return {request};
};

describe('#buildFilterableCommerceAPIRequest', () => {
  let state: StateNeededForFilterableCommerceAPIRequest;
  let navigatorContext: NavigatorContext;

  const mockPaginatedCommerceAPIRequest = buildMockPaginatedCommerceAPIRequest();

  const setState = (configuration?: Partial<StateNeededForFilterableCommerceAPIRequest>) => {
    state = {
      configuration: getConfigurationInitialState(),
      cart: getCartInitialState(),
      commerceContext: getContextInitialState(),
      commercePagination: getCommercePaginationInitialState(),
      commerceFacetSet: getCommerceFacetSetInitialState(),
      commerceSort: getCommerceSortInitialState(),
      ...configuration,
    };
  };

  const setNavigatorContext = (configuration?: Partial<NavigatorContext>) => {
    navigatorContext = {
      ...defaultNodeJSNavigatorContextProvider(),
      ...configuration,
    };
  };
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(buildPaginatedCommerceAPIRequest).mockReturnValue(mockPaginatedCommerceAPIRequest);
    setState();
    setNavigatorContext();
  });

  it('sets base properties to the value returned by #buildPaginatedCommerceAPIRequest(#state, #navigatorContext)', () => {
    const {
      facets: _facets,
      sort: _sort,
      ...restOfRequest
    } = buildFilterableCommerceAPIRequest(state, navigatorContext);

    expect(buildPaginatedCommerceAPIRequest).toHaveBeenCalledWith(state, navigatorContext);
    expect(restOfRequest).toEqual(mockPaginatedCommerceAPIRequest);
  });

  it('when #state.facetOrder is defined but #state.commerceFacetSet is not, sets #facets to an empty array', () => {
    state.facetOrder = ['facet_id'];
    delete state.commerceFacetSet;

    const request = buildFilterableCommerceAPIRequest(state, navigatorContext);

    expect(request.facets).toEqual([]);
  });

  it('when #state.commerceFacetSet is defined but #state.facetOrder is not, sets #facets to an empty array', () => {
    state.commerceFacetSet = {
      facet_id: buildMockCommerceFacetSlice(),
    };
    delete state.facetOrder;

    const request = buildFilterableCommerceAPIRequest(state, navigatorContext);

    expect(request.facets).toEqual([]);
  });

  describe('when #state.facetOrder and #state.commerceFacetSet are both defined', () => {
    let facet1: CommerceFacetSlice;
    let facet2: CommerceFacetSlice;

    const facetId1 = 'some-facet-id-1';
    const facetId2 = 'some-facet-id-2';

    beforeEach(() => {
      facet1 = buildMockCommerceFacetSlice({
        request: {
          ...buildMockCommerceFacetRequest({
            facetId: facetId1,
            values: [buildMockCommerceNumericFacetValue()],
          }),
        },
      });

      facet2 = buildMockCommerceFacetSlice({
        request: {
          ...buildMockCommerceFacetRequest({
            facetId: facetId2,
            values: [buildMockCommerceRegularFacetValue()],
          }),
        },
      });

      state.facetOrder = [facetId1, facetId2];

      state.commerceFacetSet = {
        [facetId1]: facet1,
        [facetId2]: facet2,
      };
    });

    it('when #state.commerceFacetSet[f].values is non-empty, includes #state.commerceFacetSet[f] in the facets array', () => {
      const request = buildFilterableCommerceAPIRequest(state, navigatorContext);

      expect(request.facets).toEqual([facet1.request, facet2.request]);
    });

    it('does not change #state.commerceFacetSet', () => {
      state.commerceFacetSet![facetId2] = buildCategoryFacetSlice({
        facetId: facetId2,
        numberOfValues: 3,
        retrieveCount: 8,
        values: [selectedCategory('Accessories')],
      });
      const facetSetBeforeRequest = structuredClone(state.commerceFacetSet);

      buildFilterableCommerceAPIRequest(state, navigatorContext);

      expect(state.commerceFacetSet).toEqual(facetSetBeforeRequest);
    });

    it('when #state.commerceFacetSet[e].values is empty, does not include #state.commerceFacetSet[e] in the #facets array', () => {
      const facetId3 = 'some-facet-id-3';
      const facet3 = buildMockCommerceFacetSlice({
        request: {
          ...buildMockCommerceFacetRequest({
            facetId: facetId3,
          }),
          values: [],
        },
      });

      state.facetOrder = [facet1.request.facetId, facet2.request.facetId];

      state.commerceFacetSet![facetId3] = facet3;
      state.facetOrder.push(facetId3);

      const request = buildFilterableCommerceAPIRequest(state, navigatorContext);

      expect(request.facets).toEqual([facet1.request, facet2.request]);
    });

    it('when #state.manualNumericFacetSet[f].values and #state.commerceFacetSet[f].values are both non-empty, uses #state.manualNumericFacetSet[e].values for the corresponding element in the #facets array', () => {
      state.manualNumericFacetSet = {
        [facetId1]: {
          manualRange: {
            end: 20,
            endInclusive: false,
            start: 11,
            state: 'selected',
          },
        },
      };

      const request = buildFilterableCommerceAPIRequest(state, navigatorContext);

      const facet1InRequest = request.facets?.find((facet) => facet.facetId === facetId1);

      expect(facet1InRequest?.values).toEqual([
        {
          start: 11,
          end: 20,
          endInclusive: false,
          state: 'selected',
        },
      ]);
    });

    describe('when #state.commerceFacetSet[f] is a hierarchical facet', () => {
      const getCategoryFacetInRequest = () =>
        buildFilterableCommerceAPIRequest(state, navigatorContext).facets?.find(
          (facet) => facet.facetId === facetId2
        );

      const setCategoryFacet = (request: Partial<CategoryFacetRequest>) => {
        state.commerceFacetSet![facetId2] = buildCategoryFacetSlice({
          facetId: facetId2,
          ...request,
        });
      };

      it('keeps #retrieveCount and #isFieldExpanded in the corresponding element of the #facets array', () => {
        setCategoryFacet({
          numberOfValues: 3,
          retrieveCount: 8,
          isFieldExpanded: true,
          values: [selectedCategory('Accessories')],
        });

        expect(getCategoryFacetInRequest()).toMatchObject({
          retrieveCount: 8,
          isFieldExpanded: true,
        });
      });

      it('when no value is selected, sets #numberOfValues to #state.commerceFacetSet[f].request.numberOfValues', () => {
        setCategoryFacet({
          numberOfValues: 3,
          retrieveCount: 8,
          values: [idleCategory('Accessories', [idleCategory('Hats')])],
        });

        expect(getCategoryFacetInRequest()?.numberOfValues).toBe(3);
      });

      it('when a value is selected, sets #numberOfValues to #state.commerceFacetSet[f].request.retrieveCount', () => {
        setCategoryFacet({
          numberOfValues: 3,
          retrieveCount: 8,
          values: [selectedCategory('Accessories')],
        });

        expect(getCategoryFacetInRequest()?.numberOfValues).toBe(8);
      });

      it('when a nested value is selected, sets #numberOfValues to #state.commerceFacetSet[f].request.retrieveCount', () => {
        setCategoryFacet({
          numberOfValues: 3,
          retrieveCount: 8,
          values: [idleCategory('Accessories', [selectedCategory('Hats')])],
        });

        expect(getCategoryFacetInRequest()?.numberOfValues).toBe(8);
      });

      it('when a value is selected and #state.commerceFacetSet[f].request.numberOfValues is undefined, sets #numberOfValues to #state.commerceFacetSet[f].request.retrieveCount', () => {
        setCategoryFacet({
          retrieveCount: 8,
          values: [selectedCategory('Accessories')],
        });

        expect(getCategoryFacetInRequest()?.numberOfValues).toBe(8);
      });

      it('when a value is selected and #state.commerceFacetSet[f].request.retrieveCount is undefined, sets #numberOfValues to #state.commerceFacetSet[f].request.numberOfValues', () => {
        setCategoryFacet({
          numberOfValues: 3,
          values: [selectedCategory('Accessories')],
        });

        expect(getCategoryFacetInRequest()?.numberOfValues).toBe(3);
      });
    });
  });

  describe('when the commerce facet reducers set a hierarchical facet', () => {
    const categoryFacetId = 'ec_category';
    const brandFacetId = 'ec_brand';
    const showMoreCount = 10;
    let commerceState: CommerceAppState;

    const dispatch = (...actions: UnknownAction[]) => {
      for (const action of actions) {
        commerceState.commerceFacetSet = commerceFacetSetReducer(
          commerceState.commerceFacetSet,
          action
        );
        commerceState.facetOrder = commerceFacetOrderReducer(commerceState.facetOrder, action);
      }
    };

    const findCategoryFacet = (facets: AnyFacetRequest[] = []) =>
      facets.find((facet) => facet.facetId === categoryFacetId);

    const pickHatsInAccessories = selectCategoryFacetSearchResult({
      facetId: categoryFacetId,
      value: buildMockCategoryFacetSearchResult({path: ['Accessories'], rawValue: 'Hats'}),
    });

    beforeEach(() => {
      commerceState = buildMockCommerceState();
    });

    it.each([
      {actionName: '#restoreSearchParameters', restoreParameters: restoreSearchParameters},
      {
        actionName: '#restoreProductListingParameters',
        restoreParameters: restoreProductListingParameters,
      },
    ])(
      'when $actionName restores a category path, sets #numberOfValues to the restored #retrieveCount',
      ({restoreParameters}) => {
        dispatch(restoreParameters({cf: {[categoryFacetId]: ['Accessories', 'Hats']}}));

        const {facets} = buildFilterableCommerceAPIRequest(commerceState, navigatorContext);

        expect(findCategoryFacet(facets)).toMatchObject({retrieveCount: 8, numberOfValues: 8});
      }
    );

    describe('when a category is picked after a "show more"', () => {
      const showMoreCountInBoth = {retrieveCount: showMoreCount, numberOfValues: showMoreCount};

      beforeEach(() => {
        dispatch(
          executeSearch.fulfilled(
            buildSearchResponse({
              facets: [
                buildMockCommerceRegularFacetResponse({
                  facetId: brandFacetId,
                  field: brandFacetId,
                  values: [buildMockCommerceRegularFacetValue({value: 'Acme'})],
                }),
                buildMockCategoryFacetResponse({
                  facetId: categoryFacetId,
                  field: categoryFacetId,
                  numberOfValues: 5,
                  values: [
                    buildMockCategoryFacetValue({value: 'Accessories', path: ['Accessories']}),
                  ],
                }),
              ],
            }),
            '',
            undefined
          ),
          updateCategoryFacetNumberOfValues({
            facetId: categoryFacetId,
            numberOfValues: showMoreCount,
          })
        );
      });

      it('from facet search or field suggestions, sets #numberOfValues to the "show more" count', () => {
        dispatch(pickHatsInAccessories);

        const {facets} = buildFilterableCommerceAPIRequest(commerceState, navigatorContext);

        expect(findCategoryFacet(facets)).toMatchObject(showMoreCountInBoth);
      });

      it('from filter suggestions, sets #numberOfValues to the "show more" count', () => {
        dispatch(clearAllCoreFacets(), pickHatsInAccessories);

        const {facets} = buildFilterableCommerceAPIRequest(commerceState, navigatorContext);

        expect(findCategoryFacet(facets)).toMatchObject(showMoreCountInBoth);
      });

      it('sends the same count in the #facets of #buildCategoryFacetSearchRequest', () => {
        dispatch(pickHatsInAccessories);
        commerceState.categoryFacetSearchSet[categoryFacetId] = buildMockCategoryFacetSearch();

        const {facets} = buildCategoryFacetSearchRequest(
          categoryFacetId,
          commerceState,
          false,
          navigatorContext
        );

        expect(findCategoryFacet(facets)).toMatchObject(showMoreCountInBoth);
      });

      it('sends the same count in the #facets of #buildFacetSearchRequest', () => {
        dispatch(pickHatsInAccessories);
        commerceState.facetSearchSet[brandFacetId] = buildMockFacetSearch();

        const {facets} = buildFacetSearchRequest(
          brandFacetId,
          commerceState,
          false,
          navigatorContext
        );

        expect(findCategoryFacet(facets)).toMatchObject(showMoreCountInBoth);
      });
    });
  });

  describe('when #state.commerceSort is defined', () => {
    beforeEach(() => {
      delete state.facetOrder;
      delete state.commerceFacetSet;
    });

    it('sets #sort.sortCriteria to #state.commerceSort.appliedSort.by', () => {
      state.commerceSort = {
        ...getCommerceSortInitialState(),
        appliedSort: {
          by: SortBy.Relevance,
        },
      };

      const request = buildFilterableCommerceAPIRequest(state, navigatorContext);

      expect(request.sort).toEqual({sortCriteria: SortBy.Relevance});
    });

    it('when #state.commerceSort.appliedSort.by is SortBy.Fields, sets #sort.sortCriteria.fields', () => {
      const sortCriterion: SortCriterion = {
        by: SortBy.Fields,
        fields: [
          {
            name: 'field_name',
            direction: SortDirection.Ascending,
            displayName: 'field_display_name',
          },
        ],
      };
      state.commerceSort = {
        ...getCommerceSortInitialState(),
        appliedSort: sortCriterion,
      };

      const request = buildFilterableCommerceAPIRequest(state, navigatorContext);

      expect(request.sort?.fields).toEqual([
        {
          field: sortCriterion.fields[0].name,
          direction: sortCriterion.fields[0].direction,
        },
      ]);
    });
  });
});
