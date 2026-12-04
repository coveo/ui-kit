import type {FacetSearchType} from '../../../../../api/commerce/facet-search/facet-search-request.js';
import type {SpecificFacetSearchResult} from '../../../../../api/search/facet-search/specific-facet-search/specific-facet-search-response.js';
import type {CommerceEngine} from '../../../../../app/commerce-engine/commerce-engine.js';
import {
  executeCommerceFacetSearch,
  executeCommerceFieldSuggest,
} from '../../../../../features/commerce/facets/facet-search-set/commerce-facet-search-actions.js';
import {commerceSpecificFacetSearchSetReducer as facetSearchSet} from '../../../../../features/commerce/facets/facet-search-set/regular/commerce-specific-facet-search-set-slice.js';
import type {FacetSearchOptions} from '../../../../../features/facets/facet-search-set/facet-search-request-options.js';
import type {FacetSearchSection} from '../../../../../state/state-sections.js';
import {warnDeprecatedOnce} from '../../../../../utils/deprecation.js';
import {loadReducerError} from '../../../../../utils/errors.js';
import {
  buildFacetSearch,
  type FacetSearchProps,
} from '../../../../core/facets/facet-search/specific/headless-facet-search.js';
import type {CoreFacetSearchState} from '../searchable/headless-commerce-searchable-facet.js';
import {facetValueExclusionRemovalInstruction} from '../../../../../features/commerce/facets/facet-set/facet-value-exclusion-deprecation.js';

export type RegularFacetSearchState = CoreFacetSearchState<SpecificFacetSearchResult>;

export type RegularFacetSearch = Omit<
  ReturnType<typeof buildFacetSearch>,
  'updateCaptions' | 'state' | 'exclude' | 'singleExclude'
> & {
  /**
   * Excludes the provided value.
   *
   * @deprecated The Commerce API doesn't support facet value exclusion: it ignores an excluded value and returns it
   * as idle, so exclusion has no effect. This method has no replacement and will be removed in the next major
   * version.
   *
   * @param value - The facet search result to exclude.
   */
  exclude(value: SpecificFacetSearchResult): void;
  /**
   * Excludes the provided value, and deselects other values.
   *
   * @deprecated The Commerce API doesn't support facet value exclusion: it ignores an excluded value and returns it
   * as idle, so exclusion has no effect. This method has no replacement and will be removed in the next major
   * version.
   *
   * @param value - The facet search result to exclude.
   */
  singleExclude(value: SpecificFacetSearchResult): void;
};

export interface RegularFacetSearchProps extends Omit<
  FacetSearchProps,
  'executeFacetSearchActionCreator' | 'executeFieldSuggestActionCreator'
> {
  options: FacetSearchOptions & {type: FacetSearchType};
}

export function buildRegularFacetSearch(
  engine: CommerceEngine,
  props: RegularFacetSearchProps
): RegularFacetSearch {
  if (!loadRegularFacetSearchReducers(engine)) {
    throw loadReducerError;
  }

  const {
    state: _state,
    updateCaptions: _updateCaptions,
    ...restOfFacetSearch
  } = buildFacetSearch(engine, {
    ...props,
    executeFacetSearchActionCreator: (facetId: string) =>
      executeCommerceFacetSearch({
        facetId,
        facetSearchType: props.options.type,
      }),
    executeFieldSuggestActionCreator: (facetId: string) =>
      executeCommerceFieldSuggest({
        facetId,
        facetSearchType: props.options.type,
      }),
  });

  const warnExclusionDeprecated = (method: string) =>
    warnDeprecatedOnce(
      engine.logger,
      `The commerce facet search \`${method}\` method`,
      facetValueExclusionRemovalInstruction
    );

  return {
    ...restOfFacetSearch,

    exclude(value: SpecificFacetSearchResult) {
      warnExclusionDeprecated('exclude');
      restOfFacetSearch.exclude(value);
    },

    singleExclude(value: SpecificFacetSearchResult) {
      warnExclusionDeprecated('singleExclude');
      restOfFacetSearch.singleExclude(value);
    },
  };
}

function loadRegularFacetSearchReducers(
  engine: CommerceEngine
): engine is CommerceEngine<FacetSearchSection> {
  engine.addReducers({facetSearchSet});
  return true;
}
