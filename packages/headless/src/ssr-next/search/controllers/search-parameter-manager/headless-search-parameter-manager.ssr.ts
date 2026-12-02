import type {SearchEngine} from '../../../../app/search-engine/search-engine.js';
import {
  buildSearchParameterManager,
  type SearchParameterManager,
} from '../../../../controllers/search-parameter-manager/headless-search-parameter-manager.js';
import {loadAdvancedSearchQueryActions} from '../../../../features/advanced-search-queries/advanced-search-queries-actions-loader.js';
import {loadFacetOptionsActions} from '../../../../features/facet-options/facet-options-actions-loader.js';
import {loadAutomaticFacetSetActions} from '../../../../features/facets/automatic-facet-set/automatic-facet-set-actions-loader.js';
import {loadCategoryFacetSetActions} from '../../../../features/facets/category-facet-set/category-facet-set-actions-loader.js';
import {loadFacetSetActions} from '../../../../features/facets/facet-set/facet-set-actions-loader.js';
import {loadDateFacetSetActions} from '../../../../features/facets/range-facets/date-facet-set/date-facet-actions-loader.js';
import {loadNumericFacetSetActions} from '../../../../features/facets/range-facets/numeric-facet-set/numeric-facet-actions-loader.js';
import {loadPaginationActions} from '../../../../features/pagination/pagination-actions-loader.js';
import {loadQueryActions} from '../../../../features/query/query-actions-loader.js';
import {loadSortCriteriaActions} from '../../../../features/sort-criteria/sort-criteria-actions-loader.js';
import {loadStaticFilterSetActions} from '../../../../features/static-filter-set/static-filter-set-actions-loader.js';
import {loadTabSetActions} from '../../../../features/tab-set/tab-set-actions-loader.js';
import type {ControllerDefinition} from '../../types/controller-definition.js';

export * from '../../../../controllers/search-parameter-manager/headless-search-parameter-manager.js';

export interface SearchParameterManagerDefinition extends ControllerDefinition<
  SearchEngine,
  SearchParameterManager
> {}

/**
 * Defines the `SearchParameterManager` controller that every search engine definition includes as
 * `parameterManager`. It is fed by the `searchParams` option of `fetchStaticState()`.
 *
 * @internal
 */
export function defineSearchParameterManager(): SearchParameterManagerDefinition {
  return {
    build: (engine, {buildConfig}) => {
      loadSearchParameterManagerSlices(engine);
      return buildSearchParameterManager(engine, {
        initialState: {parameters: buildConfig.searchParams ?? {}},
      });
    },
  };
}

// The search engine registers `configuration` and `debug` itself.
function loadSearchParameterManagerSlices(engine: SearchEngine) {
  loadAdvancedSearchQueryActions(engine);
  loadAutomaticFacetSetActions(engine);
  loadCategoryFacetSetActions(engine);
  loadDateFacetSetActions(engine);
  loadFacetOptionsActions(engine);
  loadFacetSetActions(engine);
  loadNumericFacetSetActions(engine);
  loadPaginationActions(engine);
  loadQueryActions(engine);
  loadSortCriteriaActions(engine);
  loadStaticFilterSetActions(engine);
  loadTabSetActions(engine);
}
