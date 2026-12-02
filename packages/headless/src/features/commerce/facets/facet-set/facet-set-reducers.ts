import type {FacetValueState} from '../../../facets/facet-api/value.js';
import type {FacetValueRequest} from '../../../facets/facet-set/interfaces/request.js';
import type {NumericRangeRequest} from '../../../facets/range-facets/numeric-facet-set/interfaces/request.js';
import type {Parameters} from '../../parameters/parameters-actions.js';
import type {CommerceFacetSetState} from './facet-set-state.js';
import type {
  CategoryFacetRequest,
  CategoryFacetValueRequest,
  NumericFacetRequest,
} from './interfaces/request.js';

export function restoreFromParameters(state: CommerceFacetSetState, action: {payload: Parameters}) {
  for (const facetId of Object.keys(state)) {
    delete state[facetId];
  }

  if (action.payload.f) {
    restoreFacets(state, action.payload.f);
  }
  if (action.payload.nf) {
    restoreRangeFacets(state, action.payload.nf);
  }
  if (action.payload.mnf) {
    restoreManualRangeFacets(state, action.payload.mnf);
  }
  if (action.payload.cf) {
    restoreCategoryFacets(state, action.payload.cf);
  }
}

function restoreFacets(state: CommerceFacetSetState, parameterFacets: Record<string, string[]>) {
  const entries = Object.entries(parameterFacets);
  for (const [facetId, values] of entries) {
    state[facetId] = {
      request: {
        ...restoreFacet(facetId),
        type: 'regular',
        values: values.map(
          (value) =>
            ({
              ...restoreFacetValue(),
              value,
            }) as FacetValueRequest
        ),
      },
    };
  }
}

function restoreRangeFacets<T extends NumericFacetRequest>(
  state: CommerceFacetSetState,
  parameterFacets: Record<string, T['values']>
) {
  const entries = Object.entries(parameterFacets);
  for (const [facetId, values] of entries) {
    state[facetId] = {
      request: {
        ...restoreFacet(facetId),
        type: 'numericalRange',
        values: values.map(
          (value) =>
            ({
              start: value.start,
              end: value.end,
              endInclusive: value.endInclusive,
              ...restoreFacetValue(),
            }) as NumericRangeRequest
        ),
      },
    };
  }
}

function restoreManualRangeFacets<T extends NumericFacetRequest>(
  state: CommerceFacetSetState,
  parameterFacets: Record<string, T['values']>
) {
  const entries = Object.entries(parameterFacets);
  for (const [facetId, values] of entries) {
    state[facetId] = {
      request: {
        ...restoreFacet(facetId),
        type: 'numericalRange',
        interval: 'continuous',
        values: values.map(
          (value) =>
            ({
              start: value.start,
              end: value.end,
              endInclusive: value.endInclusive,
              ...restoreFacetValue(),
            }) as NumericRangeRequest
        ),
      },
    };
  }
}

function restoreCategoryFacets(
  state: CommerceFacetSetState,
  parameterFacets: Record<string, string[]>
) {
  const entries = Object.entries(parameterFacets);
  for (const [facetId, path] of entries) {
    state[facetId] = {
      request: {
        ...restoreFacet(facetId),
        type: 'hierarchical',
        values: [],
        // eslint-disable-next-line @cspell/spellchecker
        // TODO CAPI-966: Remove delimitingCharacter
        delimitingCharacter: '|',
        // In the CAPI, the default retrieveCount is 5, while the default
        // numberOfValues is 8. We explicitly set retrieveCount to 8 when
        // restoring category facets to ensure a consistent show more / show
        // less behavior, given that the retrieveCount is not returned in the
        // API response.
        retrieveCount: 8,
      } as CategoryFacetRequest,
    };
    selectPath(state[facetId].request as CategoryFacetRequest, path);
  }
}

function restoreFacet(facetId: string) {
  // eslint-disable-next-line @cspell/spellchecker
  // TODO CAPI-966: Only set facet field
  // TODO: PR 4 of docs/adr/0001-keep-the-commerce-facet-request-in-v3-without-an-opt-in.md stops sending
  // `isFieldExpanded` and `preventAutoSelect`; remove them here then.
  return {
    facetId,
    field: facetId,
    isFieldExpanded: false,
    preventAutoSelect: false,
  };
}

function restoreFacetValue() {
  // eslint-disable-next-line @cspell/spellchecker
  // TODO CAPI-966: Only set facet value state
  // TODO: PR 4 of docs/adr/0001-keep-the-commerce-facet-request-in-v3-without-an-opt-in.md stops sending
  // `isAutoSelected`, `isSuggested` and `moreValuesAvailable` on facet values; remove them here then.
  return {
    state: 'selected' as FacetValueState,
    isAutoSelected: false,
    isSuggested: false,
    moreValuesAvailable: true,
  };
}

export function buildSelectedFacetValueRequest(rawValue: string) {
  return {state: 'selected', value: rawValue};
}

export function selectPath(
  request: CategoryFacetRequest,
  path: string[],
  initialNumberOfValues?: number
) {
  request.values = buildCurrentValuesFromPath(path);
  request.numberOfValues = initialNumberOfValues;
  request.preventAutoSelect = true;
}

function buildCurrentValuesFromPath(path: string[]) {
  if (!path.length) {
    return [];
  }

  const root = buildCategoryFacetValueRequest(path[0]);
  let curr = root;

  const [_first, ...rest] = path;
  for (const segment of rest) {
    const next = buildCategoryFacetValueRequest(segment);
    curr.children.push(next);
    curr = next;
  }

  curr.state = 'selected';

  return [root];
}

export function buildCategoryFacetValueRequest(value: string): CategoryFacetValueRequest {
  return {
    children: [],
    state: 'idle',
    value,
  };
}
