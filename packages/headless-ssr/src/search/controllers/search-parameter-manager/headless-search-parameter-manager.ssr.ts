import type {SearchEngine} from '@coveo/headless';
import {buildSearchParameterManager, type SearchParameterManager} from '@coveo/headless';
import {loadAdvancedSearchQueryActions} from '@coveo/headless';
import {loadFacetOptionsActions} from '@coveo/headless';
import {loadAutomaticFacetSetActions} from '@coveo/headless';
import {loadCategoryFacetSetActions} from '@coveo/headless';
import {loadFacetSetActions} from '@coveo/headless';
import {loadDateFacetSetActions} from '@coveo/headless';
import {loadNumericFacetSetActions} from '@coveo/headless';
import {loadPaginationActions} from '@coveo/headless';
import {loadQueryActions} from '@coveo/headless';
import {loadSortCriteriaActions} from '@coveo/headless';
import {loadStaticFilterSetActions} from '@coveo/headless';
import {loadTabSetActions} from '@coveo/headless';
import type {ControllerDefinition} from '../../types/controller-definition.js';

export {
  type SearchParameterManager,
  type SearchParameterManagerInitialState,
  type SearchParameterManagerState,
  type SearchParameters,
} from '@coveo/headless';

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
