import type {
  CategoryFacetValue,
  NumericFacetValue,
  RegularFacetValue,
} from '../features/commerce/facets/facet-set/interfaces/response.js';

export function buildMockCommerceRegularFacetValue(
  config: Partial<RegularFacetValue> = {}
): RegularFacetValue {
  return {
    value: '',
    state: 'idle',
    numberOfResults: 0,
    ...config,
  };
}

export function buildMockCommerceNumericFacetValue(
  config: Partial<NumericFacetValue> = {}
): NumericFacetValue {
  return {
    end: 0,
    endInclusive: false,
    numberOfResults: 0,
    start: 0,
    state: 'idle',
    ...config,
  };
}

export function buildMockCategoryFacetValue(
  config: Partial<CategoryFacetValue> = {}
): CategoryFacetValue {
  return {
    children: [],
    isLeafValue: false,
    moreValuesAvailable: false,
    numberOfResults: 0,
    path: [],
    state: 'idle',
    value: '',
    ...config,
  };
}
