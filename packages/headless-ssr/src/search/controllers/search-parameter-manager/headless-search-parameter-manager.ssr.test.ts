import {beforeEach, describe, expect, it, vi} from 'vitest';
import {buildSearchParameterManager} from '@coveo/headless-src/controllers/search-parameter-manager/headless-search-parameter-manager.js';
import {advancedSearchQueriesReducer} from '@coveo/headless-src/features/advanced-search-queries/advanced-search-queries-slice.js';
import {facetOptionsReducer} from '@coveo/headless-src/features/facet-options/facet-options-slice.js';
import {automaticFacetSetReducer} from '@coveo/headless-src/features/facets/automatic-facet-set/automatic-facet-set-slice.js';
import {categoryFacetSetReducer} from '@coveo/headless-src/features/facets/category-facet-set/category-facet-set-slice.js';
import {facetSetReducer} from '@coveo/headless-src/features/facets/facet-set/facet-set-slice.js';
import {dateFacetSetReducer} from '@coveo/headless-src/features/facets/range-facets/date-facet-set/date-facet-set-slice.js';
import {numericFacetSetReducer} from '@coveo/headless-src/features/facets/range-facets/numeric-facet-set/numeric-facet-set-slice.js';
import {paginationReducer} from '@coveo/headless-src/features/pagination/pagination-slice.js';
import {queryReducer} from '@coveo/headless-src/features/query/query-slice.js';
import {sortCriteriaReducer} from '@coveo/headless-src/features/sort-criteria/sort-criteria-slice.js';
import {staticFilterSetReducer} from '@coveo/headless-src/features/static-filter-set/static-filter-set-slice.js';
import {tabSetReducer} from '@coveo/headless-src/features/tab-set/tab-set-slice.js';
import {buildMockSSRSearchEngine} from '@coveo/headless-src/test/mock-engine-v2.js';
import {buildMockNavigatorContext} from '@coveo/headless-src/test/mock-navigator-context.js';
import {createMockState} from '@coveo/headless-src/test/mock-state.js';
import type {SSRSearchEngine} from '../../types/build.js';
import {
  defineSearchParameterManager,
  type SearchParameterManagerDefinition,
} from './headless-search-parameter-manager.ssr.js';

vi.mock(
  '@coveo/headless-src/controllers/search-parameter-manager/headless-search-parameter-manager.js'
);
const buildSearchParameterManagerMock = vi.mocked(buildSearchParameterManager);

describe('define search parameter manager', () => {
  let definition: SearchParameterManagerDefinition;
  let engine: SSRSearchEngine;

  beforeEach(() => {
    definition = defineSearchParameterManager();
    engine = buildMockSSRSearchEngine(createMockState());
    buildSearchParameterManagerMock.mockClear();
  });

  it('should return a definition with a build function', () => {
    expect(definition).toMatchObject<SearchParameterManagerDefinition>({
      build: expect.any(Function),
    });
  });

  it('should add the slices the parameter manager reads to the engine', () => {
    definition.build(engine, {buildConfig: {navigatorContext: buildMockNavigatorContext()}});

    const addedReducers = Object.assign(
      {},
      ...vi.mocked(engine.addReducers).mock.calls.map(([reducers]) => reducers)
    );
    expect(addedReducers).toEqual({
      advancedSearchQueries: advancedSearchQueriesReducer,
      automaticFacetSet: automaticFacetSetReducer,
      categoryFacetSet: categoryFacetSetReducer,
      dateFacetSet: dateFacetSetReducer,
      facetOptions: facetOptionsReducer,
      facetSet: facetSetReducer,
      numericFacetSet: numericFacetSetReducer,
      pagination: paginationReducer,
      query: queryReducer,
      sortCriteria: sortCriteriaReducer,
      staticFilterSet: staticFilterSetReducer,
      tabSet: tabSetReducer,
    });
  });

  it('should build the parameter manager with the search params passed to fetchStaticState()', () => {
    definition.build(engine, {
      buildConfig: {
        navigatorContext: buildMockNavigatorContext(),
        searchParams: {q: 'test', firstResult: 10},
      },
    });

    expect(buildSearchParameterManagerMock).toHaveBeenCalledWith(engine, {
      initialState: {parameters: {q: 'test', firstResult: 10}},
    });
  });

  it('should build the parameter manager with no parameters when the request carries none', () => {
    definition.build(engine, {buildConfig: {navigatorContext: buildMockNavigatorContext()}});

    expect(buildSearchParameterManagerMock).toHaveBeenCalledWith(engine, {
      initialState: {parameters: {}},
    });
  });
});
