import {createReducer} from '@reduxjs/toolkit';
import {selectCategoryFacetSearchResult} from '../../facets/facet-search-set/category/category-facet-search-actions.js';
import {selectFacetSearchResult} from '../../facets/facet-search-set/specific/specific-facet-search-actions.js';
import type {ToggleSelectFacetValueActionCreatorPayload} from '../../facets/facet-set/facet-set-actions.js';
import type {NumericRangeRequest} from '../../facets/range-facets/numeric-facet-set/interfaces/request.js';
import {setView} from '../context/context-actions.js';
import {
  type ToggleSelectCategoryFacetValuePayload,
  toggleSelectCategoryFacetValue,
} from '../facets/category-facet/category-facet-actions.js';
import {
  clearAllCoreFacets,
  type DeselectAllValuesInCoreFacetPayload,
  deleteAllCoreFacets,
  deselectAllValuesInCoreFacet,
} from '../facets/core-facet/core-facet-actions.js';
import {
  type ToggleSelectNumericFacetValuePayload,
  toggleSelectNumericFacetValue,
  type UpdateManualNumericFacetRangePayload,
  updateManualNumericFacetRange,
} from '../facets/numeric-facet/numeric-facet-actions.js';
import {toggleSelectFacetValue} from '../facets/regular-facet/regular-facet-actions.js';
import {
  type NextPagePayload,
  nextPage,
  type PreviousPagePayload,
  previousPage,
  type SelectPagePayload,
  type SetPageSizePayload,
  selectPage,
  setPageSize,
} from '../pagination/pagination-actions.js';
import {fetchProductListing} from '../product-listing/product-listing-actions.js';
import {restoreProductListingParameters} from '../product-listing-parameters/product-listing-parameters-actions.js';
import {type UpdateQueryPayload, updateQuery} from '../query/query-actions.js';
import {selectQuerySuggestion} from '../query-suggest/query-suggest-actions.js';
import {executeSearch} from '../search/search-actions.js';
import {restoreSearchParameters} from '../search-parameters/search-parameters-actions.js';
import {type ApplySortPayload, applySort} from '../sort/sort-actions.js';
import {
  type CommerceParametersState,
  getCommerceParametersInitialState,
} from './parameters-state.js';

export const parametersReducer = createReducer(getCommerceParametersInitialState(), (builder) => {
  builder
    .addCase(nextPage, (state, action) => handleNextPage(state, action.payload))

    .addCase(previousPage, (state, action) => handlePreviousPage(state, action.payload))

    .addCase(selectPage, (state, action) => handleSelectPage(state, action.payload))

    .addCase(setPageSize, (state, action) => handleSetPageSize(state, action.payload))

    .addCase(applySort, (state, action) => handleApplySort(state, action.payload))

    .addCase(updateQuery, (state, action) => handleUpdateQuery(state, action.payload))

    .addCase(selectQuerySuggestion, (state, action) =>
      handleUpdateQuery(state, {query: action.payload.expression})
    )

    .addCase(clearAllCoreFacets, (state) => handleClearAllCoreFacets(state))

    .addCase(deleteAllCoreFacets, (state) => handleClearAllCoreFacets(state))

    .addCase(deselectAllValuesInCoreFacet, (state, action) =>
      handleDeselectAllValuesInCoreFacet(state, action.payload)
    )

    .addCase(toggleSelectCategoryFacetValue, (state, action) =>
      handleToggleCategoryFacetValue(state, action.payload)
    )

    .addCase(selectCategoryFacetSearchResult, (state, action) =>
      handleSelectCategoryFacetSearchResult(state, action)
    )

    .addCase(toggleSelectFacetValue, (state, action) =>
      handleToggleSelectFacetValue(state, action.payload)
    )

    .addCase(selectFacetSearchResult, (state, action) =>
      handleSelectFacetSearchResult(state, action)
    )

    .addCase(toggleSelectNumericFacetValue, (state, action) =>
      handleToggleSelectNumericFacetValue(state, action.payload)
    )

    .addCase(updateManualNumericFacetRange, (state, action) =>
      handleUpdateManualNumericFacetRange(state, action.payload)
    )

    .addCase(setView, getCommerceParametersInitialState)

    .addCase(restoreProductListingParameters, (state, action) => {
      state = action.payload;
      return state;
    })

    .addCase(restoreSearchParameters, (state, action) => {
      state = action.payload;
      return state;
    })

    .addCase(executeSearch.fulfilled, (state, action) =>
      handleResponsePage(state, action.payload.response.pagination.page)
    )

    .addCase(fetchProductListing.fulfilled, (state, action) =>
      handleResponsePage(state, action.payload.response.pagination.page)
    );
});

const handleResponsePage = (state: CommerceParametersState, page: number) => {
  state.page = page > 0 ? page : undefined;
};

const handleNextPage = (state: CommerceParametersState, payload?: NextPagePayload) => {
  if (payload?.slotId !== undefined) {
    return;
  }

  if (state.page !== undefined) {
    state.page++;
    return;
  }

  state.page = 1;
};

const handlePreviousPage = (state: CommerceParametersState, payload?: PreviousPagePayload) => {
  if (payload?.slotId !== undefined) {
    return;
  }

  if (state.page !== undefined && state.page > 1) {
    state.page--;
    return;
  }

  state.page = undefined;
};

const handleSelectPage = (state: CommerceParametersState, payload: SelectPagePayload) => {
  if (payload?.slotId !== undefined) {
    return;
  }

  state.page = payload.page > 0 ? payload.page : undefined;
};

const handleSetPageSize = (state: CommerceParametersState, payload: SetPageSizePayload) => {
  if (payload?.slotId !== undefined) {
    return;
  }

  state.page = undefined;

  if (payload.pageSize === 0) {
    state.perPage = undefined;
    return;
  }

  state.perPage = payload.pageSize;
};

const handleApplySort = (state: CommerceParametersState, payload: ApplySortPayload) => {
  state.page = undefined;
  state.sortCriteria = payload;
};

const handleUpdateQuery = (state: CommerceParametersState, payload: UpdateQueryPayload) => {
  state.page = undefined;

  const {query} = payload;
  if (query === undefined || query.trim() === '') {
    state.q = undefined;
    return;
  }

  state.q = query;
};

const handleClearAllCoreFacets = (state: CommerceParametersState) => {
  state.page = undefined;
  state.cf = undefined;
  state.mnf = undefined;
  state.nf = undefined;
  state.f = undefined;
};

const handleDeselectAllValuesInCoreFacet = (
  state: CommerceParametersState,
  payload: DeselectAllValuesInCoreFacetPayload
) => {
  const {facetId} = payload;

  state.page = undefined;

  if (state.cf) {
    delete state.cf[facetId];
    Object.keys(state.cf).length === 0 && delete state.cf;
  }

  if (state.mnf) {
    delete state.mnf[facetId];
    Object.keys(state.mnf).length === 0 && delete state.mnf;
  }

  if (state.nf) {
    delete state.nf[facetId];
    Object.keys(state.nf).length === 0 && delete state.nf;
  }

  if (state.f) {
    delete state.f[facetId];
    Object.keys(state.f).length === 0 && delete state.f;
  }
};

const handleToggleCategoryFacetValue = (
  state: CommerceParametersState,
  payload: ToggleSelectCategoryFacetValuePayload
) => {
  state.page = undefined;

  if (payload.selection.state === 'selected') {
    state.cf ??= {};
    delete state.cf[payload.facetId];
    if (Object.keys(state.cf).length === 0) {
      state.cf = undefined;
    }
    return;
  }

  state.cf ??= {};
  state.cf[payload.facetId] = payload.selection.path;
};

const handleSelectCategoryFacetSearchResult = (
  state: CommerceParametersState,
  action: ReturnType<typeof selectCategoryFacetSearchResult>
) => {
  const payload = action.payload;
  state.page = undefined;

  state.cf ??= {};
  state.cf[payload.facetId] = [...payload.value.path, payload.value.rawValue];
};

const handleToggleSelectFacetValue = (
  state: CommerceParametersState,
  payload: ToggleSelectFacetValueActionCreatorPayload
) => {
  state.page = undefined;

  if (payload.selection.state === 'selected') {
    unsetRegularValue(state, payload.facetId, payload.selection.value);
    return;
  }

  state.f ??= {};
  state.f[payload.facetId] = [...(state.f[payload.facetId] ?? []), payload.selection.value];
};

const handleSelectFacetSearchResult = (
  state: CommerceParametersState,
  action: ReturnType<typeof selectFacetSearchResult>
) => {
  const payload = action.payload;
  state.page = undefined;

  state.f ??= {};
  state.f[payload.facetId] = [...(state.f[payload.facetId] ?? []), payload.value.rawValue];
};

const handleToggleSelectNumericFacetValue = (
  state: CommerceParametersState,
  payload: ToggleSelectNumericFacetValuePayload
) => {
  state.page = undefined;

  deleteFacetRanges(state, 'mnf', payload.facetId);

  if (payload.selection.state === 'selected') {
    unsetRangeValue(state, 'nf', state.nf, payload.facetId, payload.selection);
    return;
  }

  state.nf ??= {};
  state.nf[payload.facetId] = [
    ...(state.nf[payload.facetId] ?? []),
    toSelectedRange(payload.selection),
  ];
};

const handleUpdateManualNumericFacetRange = (
  state: CommerceParametersState,
  payload: UpdateManualNumericFacetRangePayload
) => {
  state.page = undefined;

  deleteFacetRanges(state, 'nf', payload.facetId);

  if (payload.state !== 'selected') {
    unsetRangeValue(state, 'mnf', state.mnf, payload.facetId, payload);
    return;
  }

  state.mnf ??= {};
  state.mnf[payload.facetId] = [toSelectedRange(payload)];
};

const toSelectedRange = ({start, end, endInclusive}: NumericRangeRequest): NumericRangeRequest => ({
  start,
  end,
  endInclusive,
  state: 'selected',
});

const unsetRegularValue = (state: CommerceParametersState, facetId: string, selection: string) => {
  if (state.f !== undefined && state.f[facetId] !== undefined) {
    state.f[facetId] = state.f[facetId].filter((value) => value !== selection);
    if (state.f[facetId].length === 0) {
      delete state.f[facetId];
    }
    if (Object.keys(state.f).length === 0) {
      state.f = undefined;
    }
  }
};

const deleteFacetRanges = (
  state: CommerceParametersState,
  stateKey: keyof Pick<CommerceParametersState, 'nf' | 'mnf'>,
  facetId: string
) => {
  const ranges = state[stateKey];
  if (ranges === undefined || ranges[facetId] === undefined) {
    return;
  }

  delete ranges[facetId];
  if (Object.keys(ranges).length === 0) {
    state[stateKey] = undefined;
  }
};

const unsetRangeValue = <T extends NumericRangeRequest>(
  state: CommerceParametersState,
  stateKey: keyof Pick<CommerceParametersState, 'nf' | 'mnf'>,
  stateParameter: Record<string, T[]> | undefined,
  facetId: string,
  selection: T
) => {
  if (stateParameter !== undefined && stateParameter[facetId] !== undefined) {
    const filtered = stateParameter[facetId].filter(
      (value) =>
        value.start !== selection.start ||
        value.end !== selection.end ||
        value.endInclusive !== selection.endInclusive
    );

    stateParameter[facetId] = filtered;
    if (stateParameter[facetId].length === 0) {
      delete stateParameter[facetId];
    }
    if (Object.keys(stateParameter).length === 0) {
      state[stateKey] = undefined;
    }
  }
};
