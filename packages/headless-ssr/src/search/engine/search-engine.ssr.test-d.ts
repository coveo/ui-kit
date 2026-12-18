import {describe, expectTypeOf, it} from 'vitest';
import type {Controller} from '@coveo/headless-src/controllers/controller/headless-controller.js';
import type {ContextPayload} from '@coveo/headless-src/features/context/context-state.js';
import {buildMockNavigatorContext} from '@coveo/headless-src/test/mock-navigator-context.js';
import type {EngineDefinition} from '../../common/types/engine.js';
import {defineBreadcrumbManager} from '../controllers/breadcrumb-manager/headless-breadcrumb-manager.ssr.js';
import {defineAutomaticFacetGenerator} from '../controllers/facets/automatic-facet-generator/headless-automatic-facet-generator.ssr.js';
import {defineResultList} from '../controllers/result-list/headless-result-list.ssr.js';
import {defineSearchBox} from '../controllers/search-box/headless-search-box.ssr.js';
import type {InferHydratedState, InferStaticState} from '../types/controller-definition.js';
import type {
  SearchControllerDefinitionsMap,
  SearchEngineDefinitionOptions,
} from '../types/engine.js';
import type {SearchStaticState as StaticStateOf} from '../types/fetch-static-state.js';
import type {SearchHydratedState as HydratedStateOf} from '../types/hydrate-static-state.js';
import type {
  ControllerBuildContext,
  ControllerDefinition as ExportedControllerDefinition,
  SearchEngine,
  SearchEngineOptions,
} from '../../index.js';
import {defineSearchEngine} from './search-engine.ssr.js';
import {buildSampleSearchEngineConfiguration} from '@coveo/headless-src/app/search-engine/search-engine-configuration.js';
import {testSampleCredentials} from '@coveo/headless-src/test/sample-credentials.js';

const controllers = {
  searchBox: defineSearchBox(),
  resultList: defineResultList(),
};

// Types the customer relies on for IntelliSense: everything below is inferred from the controllers
// of the definition, with no annotation on the customer's side.
const {searchEngineDefinition, standaloneEngineDefinition} = defineSearchEngine({
  configuration: buildSampleSearchEngineConfiguration(testSampleCredentials),
  controllers,
});

type SearchStaticState = InferStaticState<typeof searchEngineDefinition>;
type SearchHydratedState = InferHydratedState<typeof searchEngineDefinition>;

describe('defineSearchEngine', () => {
  it('should hydrate each definition with the static state it fetched, as is', () => {
    expectTypeOf<
      Parameters<typeof searchEngineDefinition.hydrateStaticState>[0]
    >().toEqualTypeOf<SearchStaticState>();
    expectTypeOf<
      Parameters<typeof standaloneEngineDefinition.hydrateStaticState>[0]
    >().toEqualTypeOf<InferStaticState<typeof standaloneEngineDefinition>>();
  });

  it('should take the navigator context per request, not on the definition', () => {
    const options = {configuration: buildSampleSearchEngineConfiguration(testSampleCredentials)};
    const withProvider = {...options, navigatorContextProvider: () => buildMockNavigatorContext()};
    defineSearchEngine({...options, controllers: {}});
    // @ts-expect-error: a navigatorContextProvider spread from shared options.
    defineSearchEngine({...withProvider, controllers: {}});
    // @ts-expect-error: a navigatorContextProvider in an options variable.
    defineSearchEngine(withProvider);
    expectTypeOf<SearchStaticState>().toHaveProperty('navigatorContext');
    expectTypeOf<SearchStaticState['accessToken']>().toEqualTypeOf<string | undefined>();
  });

  it('should export ControllerDefinition to type a hand-written definition built with the page facts', () => {
    type Definition = ExportedControllerDefinition<SearchEngine, Controller>;
    expectTypeOf<Parameters<Definition['build']>[1]>().toEqualTypeOf<ControllerBuildContext>();
  });

  it('should accept options typed with the SearchEngineOptions of the sub-package', () => {
    const options: SearchEngineOptions = {
      configuration: buildSampleSearchEngineConfiguration(testSampleCredentials),
    };
    defineSearchEngine({...options, controllers: {searchBox: defineSearchBox()}});
  });

  it('should take page facts only, with the custom context as one of them', () => {
    type SearchFetchOptions = Parameters<typeof searchEngineDefinition.fetchStaticState>[0];
    expectTypeOf<SearchFetchOptions['context']>().toEqualTypeOf<ContextPayload | undefined>();
    expectTypeOf<SearchFetchOptions>().not.toHaveProperty('controllers');
    expectTypeOf<SearchStaticState>().not.toHaveProperty('controllerProps');
    expectTypeOf<SearchStaticState['controllers']>().toHaveProperty('context');
  });

  it('should list the defined controllers and the parameter manager in the static state', () => {
    expectTypeOf<SearchStaticState['controllers']>().toHaveProperty('searchBox');
    expectTypeOf<SearchStaticState['controllers']>().toHaveProperty('resultList');
    expectTypeOf<SearchStaticState['controllers']>().toHaveProperty('parameterManager');
    expectTypeOf<SearchStaticState['controllers']['searchBox']>().toHaveProperty('state');
    expectTypeOf<SearchStaticState['controllers']['searchBox']>().not.toHaveProperty('subscribe');
    expectTypeOf<SearchStaticState['controllers']['parameterManager']>().not.toHaveProperty(
      'synchronize'
    );
  });

  it('should hydrate the controllers as live controllers', () => {
    expectTypeOf<SearchHydratedState['controllers']['searchBox']>().toHaveProperty('subscribe');
    expectTypeOf<SearchHydratedState['controllers']['parameterManager']>().toHaveProperty(
      'synchronize'
    );
  });
});

describe('the static and hydrated states of a search engine definition', () => {
  it('should be named after the controllers of the definition', () => {
    expectTypeOf<SearchStaticState>().toEqualTypeOf<StaticStateOf<typeof controllers>>();
    expectTypeOf<SearchHydratedState>().toEqualTypeOf<HydratedStateOf<typeof controllers>>();
  });

  it('should let code that is generic over the controllers reach the parameter manager', () => {
    function readParameterManager<TControllers extends SearchControllerDefinitionsMap>(
      staticState: StaticStateOf<TControllers>,
      hydratedState: HydratedStateOf<TControllers>
    ) {
      expectTypeOf(staticState.controllers.parameterManager.state).toHaveProperty('parameters');
      expectTypeOf(hydratedState.controllers.parameterManager).toHaveProperty('synchronize');
    }
    expectTypeOf(readParameterManager).toBeFunction();
  });

  it('should type each controller state as the server sends it, with no functions', () => {
    const {searchEngineDefinition: definition} = defineSearchEngine({
      configuration: buildSampleSearchEngineConfiguration(testSampleCredentials),
      controllers: {
        breadcrumbManager: defineBreadcrumbManager(),
        automaticFacetGenerator: defineAutomaticFacetGenerator({options: {}}),
      },
    });
    type StaticControllers = InferStaticState<typeof definition>['controllers'];
    type HydratedControllers = InferHydratedState<typeof definition>['controllers'];
    type StaticBreadcrumb =
      StaticControllers['breadcrumbManager']['state']['facetBreadcrumbs'][number];
    type HydratedBreadcrumb =
      HydratedControllers['breadcrumbManager']['state']['facetBreadcrumbs'][number];
    type StaticAutomaticFacet =
      StaticControllers['automaticFacetGenerator']['state']['automaticFacets'][number];

    expectTypeOf<StaticBreadcrumb['values'][number]>().not.toHaveProperty('deselect');
    expectTypeOf<StaticBreadcrumb['values'][number]>().toHaveProperty('value');
    expectTypeOf<HydratedBreadcrumb['values'][number]>().toHaveProperty('deselect');
    expectTypeOf<StaticAutomaticFacet>().not.toHaveProperty('toggleSelect');
    expectTypeOf<StaticAutomaticFacet['state']>().toHaveProperty('values');
  });

  it('should name exactly the defined controllers and the baked-in parameter manager and context', () => {
    type ControllerNames = 'searchBox' | 'resultList' | 'parameterManager' | 'context';
    expectTypeOf<keyof SearchHydratedState['controllers']>().toEqualTypeOf<ControllerNames>();
    expectTypeOf<keyof SearchStaticState['controllers']>().toEqualTypeOf<ControllerNames>();
  });
});

describe('SearchEngineDefinitionOptions', () => {
  it('should check a configuration kept apart from the definition, with no type argument', () => {
    const config = {
      configuration: buildSampleSearchEngineConfiguration(testSampleCredentials),
      controllers: {searchBox: defineSearchBox()},
    } satisfies SearchEngineDefinitionOptions;
    const {searchEngineDefinition: definition} = defineSearchEngine(config);

    expectTypeOf<keyof InferHydratedState<typeof definition>['controllers']>().toEqualTypeOf<
      'searchBox' | 'parameterManager' | 'context'
    >();
    expectTypeOf<{searchBox: number}>().not.toExtend<
      NonNullable<SearchEngineDefinitionOptions['controllers']>
    >();
  });
});

describe('EngineDefinition', () => {
  // What code written for any engine definition looks like: type parameters constrained to what it
  // reads, inferred from the definition passed in.
  function hydrate<
    TStaticState extends {controllers: object},
    THydratedState extends {engine: unknown; controllers: object},
  >(definition: EngineDefinition<TStaticState, THydratedState>, staticState: TStaticState) {
    return definition.hydrateStaticState(staticState);
  }

  it('should describe every search engine definition', () => {
    type FetchOptions = Parameters<typeof searchEngineDefinition.fetchStaticState>[0];
    expectTypeOf(searchEngineDefinition).toExtend<
      EngineDefinition<SearchStaticState, SearchHydratedState, FetchOptions>
    >();
    expectTypeOf(standaloneEngineDefinition).toExtend<
      EngineDefinition<SearchStaticState, SearchHydratedState, FetchOptions>
    >();
  });

  it('should keep the controllers typed in code written for any engine definition', () => {
    expectTypeOf(
      hydrate(searchEngineDefinition, {} as SearchStaticState)
    ).resolves.toEqualTypeOf<SearchHydratedState>();
  });

  it('should refuse a static state that lacks a controller of the engine definition', () => {
    const staticState = {} as SearchStaticState;
    const {searchBox: _searchBox, ...withoutSearchBox} = staticState.controllers;
    hydrate(searchEngineDefinition, {...staticState});
    // @ts-expect-error: a static state without the searchBox controller of the definition.
    hydrate(searchEngineDefinition, {...staticState, controllers: withoutSearchBox});
  });
});
