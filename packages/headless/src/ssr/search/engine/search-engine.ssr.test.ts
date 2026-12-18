import type {Middleware, UnknownAction} from '@reduxjs/toolkit';
import type {Mock} from 'vitest';
import type {SearchResponseSuccess} from '../../../api/search/search/search-response.js';
import {buildLogger, type LoggerOptions} from '../../../app/logger.js';

import {
  buildController,
  type Controller,
} from '../../../controllers/controller/headless-controller.js';
import {loadPaginationActions} from '../../../features/pagination/pagination-actions-loader.js';
import type {executeSearch} from '../../../features/search/search-actions.js';
import {buildMockNavigatorContext} from '../../../test/mock-navigator-context.js';
import {buildMockNavigatorContextProvider} from '../../../test/mock-navigator-context-provider.js';
import {buildMockResult} from '../../../test/mock-result.js';
import {buildMockSearchResponse} from '../../../test/mock-search-response.js';
import * as augmentModule from '../../common/augment-preprocess-request.js';
import type {ControllerDefinitionWithoutProps} from '../../common/types/controllers.js';
import type {
  InferBuildResult,
  InferHydratedState,
  InferStaticState,
} from '../../common/types/engine.js';
import {defineResultList} from '../controllers/result-list/headless-result-list.ssr.js';
import {
  defineSearchEngine,
  type SearchEngineDefinition,
  type SSRSearchEngine,
} from './search-engine.ssr.js';

import {buildSampleSearchEngineConfiguration} from '../../../app/search-engine/search-engine-configuration.js';
import {testSampleCredentials} from '../../../test/sample-credentials.js';
vi.mock('../../../app/logger.js');

interface CustomEngineStateReader<TState extends {}> extends Controller {
  state: TState;
}

type UnknownActionWithPossibleSearchResponsePayload = UnknownAction & {
  payload: {
    response: SearchResponseSuccess;
  };
  meta: {requestId: string};
};

function defineCustomEngineStateReader(): ControllerDefinitionWithoutProps<
  SSRSearchEngine,
  CustomEngineStateReader<SSRSearchEngine['state']>
> {
  return {
    build(engine) {
      return {
        ...buildController(engine),
        get state() {
          return engine.state;
        },
      };
    },
  };
}

function isSearchPendingAction(
  action: UnknownAction
): action is ReturnType<(typeof executeSearch)['pending']> {
  return action.type === 'search/executeSearch/pending';
}

function isSearchFulfilledAction(
  action: UnknownAction
): action is ReturnType<(typeof executeSearch)['fulfilled']> {
  return action.type === 'search/executeSearch/fulfilled';
}

function createMockResultsMiddleware(options: {defaultNumberOfResults: number}): Middleware {
  const numberOfResultsPerRequestId: {[requestId: string]: number | undefined} = {};
  return (api) => (next) => (action) => {
    const possibleSearchActionWithPayload =
      action as UnknownActionWithPossibleSearchResponsePayload;
    if (isSearchPendingAction(possibleSearchActionWithPayload)) {
      const state = api.getState() as SSRSearchEngine['state'];
      numberOfResultsPerRequestId[possibleSearchActionWithPayload.meta.requestId] =
        state.pagination?.numberOfResults ?? options.defaultNumberOfResults;
      return next(action);
    }
    if (isSearchFulfilledAction(action as UnknownAction)) {
      const newAction = JSON.parse(
        JSON.stringify(possibleSearchActionWithPayload)
      ) as UnknownActionWithPossibleSearchResponsePayload;
      newAction.payload.response.results = Array.from(
        {
          length: numberOfResultsPerRequestId[possibleSearchActionWithPayload.meta.requestId]!,
        },
        (_, index) => buildMockResult({title: `Result #${index}`})
      );
      return next(newAction);
    }
    return next(action);
  };
}

describe('SSR', () => {
  const mockNavigatorContextProvider = buildMockNavigatorContextProvider();
  const mockPreprocessRequest = vi.fn(async (req) => req);

  describe('define search engine', () => {
    type StaticState = InferStaticState<typeof engineDefinition>;
    type HydratedState = InferHydratedState<typeof engineDefinition>;
    type BuildResult = InferBuildResult<typeof engineDefinition>;
    type AnyState = StaticState | HydratedState | BuildResult;

    const defaultNumberOfResults = 12;
    let mockedLoggerWarn: Mock;
    let engineDefinition: SearchEngineDefinition<{
      engineStateReader: ReturnType<typeof defineCustomEngineStateReader>;
      resultList: ReturnType<typeof defineResultList>;
    }>;

    function getResultsPerPage(state: AnyState) {
      return (
        state.controllers.engineStateReader.state.pagination?.numberOfResults ??
        defaultNumberOfResults
      );
    }

    beforeEach(() => {
      mockedLoggerWarn = vi.fn();
      vi.mocked(buildLogger).mockReturnValue({
        warn: mockedLoggerWarn,
        error: vi.fn(),
        debug: vi.fn(),
        info: vi.fn(),
      } as unknown as ReturnType<typeof buildLogger>);

      engineDefinition = defineSearchEngine({
        configuration: {
          ...buildSampleSearchEngineConfiguration(testSampleCredentials),
          analytics: {enabled: false},
          preprocessRequest: mockPreprocessRequest,
        },
        controllers: {
          engineStateReader: defineCustomEngineStateReader(),
          resultList: defineResultList(),
        },
        navigatorContextProvider: mockNavigatorContextProvider,
        loggerOptions: {level: 'warn'} as LoggerOptions,
        middlewares: [createMockResultsMiddleware({defaultNumberOfResults})],
      });
    });

    it('returns 3 functions (where two are composite)', () => {
      const {build, fetchStaticState, hydrateStaticState} = engineDefinition;
      expect(typeof build).toBe('function');
      expect(typeof fetchStaticState).toBe('function');
      expect(typeof hydrateStaticState).toBe('function');
      expect(typeof fetchStaticState.fromBuildResult).toBe('function');
      expect(typeof hydrateStaticState.fromBuildResult).toBe('function');
    });

    it('gets build result', async () => {
      const {build} = engineDefinition;
      const buildResult = await build();
      expect(buildResult.engine).toBeTruthy();
      expect(buildResult.controllers).toBeTruthy();
    });

    it('fetches initial state of engine', async () => {
      const fetchStaticState = vi.mocked(engineDefinition.fetchStaticState);
      const staticState = await fetchStaticState();
      expect(staticState).toBeTruthy();
      expect(getResultsPerPage(staticState)).toBe(defaultNumberOfResults);
    });

    it('should call augmentPreprocessRequestWithForwardedFor when fetchStaticState is invoked', async () => {
      const spy = vi.spyOn(augmentModule, 'augmentPreprocessRequestWithForwardedFor');

      engineDefinition.setNavigatorContextProvider(mockNavigatorContextProvider);
      await engineDefinition.fetchStaticState();
      expect(spy).toHaveBeenCalledWith({
        loggerOptions: {level: 'warn'},
        navigatorContextProvider: mockNavigatorContextProvider,
        preprocessRequest: mockPreprocessRequest,
      });

      spy.mockRestore();
    });

    it('logs the Coveo UA-only analytics option warning once per engine definition', async () => {
      const definition = defineSearchEngine({
        configuration: {
          ...buildSampleSearchEngineConfiguration(testSampleCredentials),
          analytics: {anonymous: true},
        },
        navigatorContextProvider: mockNavigatorContextProvider,
      });
      await definition.fetchStaticState();
      await definition.fetchStaticState();

      expect(
        mockedLoggerWarn.mock.calls.filter(([message]) =>
          String(message).includes('Event Protocol ignores')
        )
      ).toHaveLength(1);
    });

    describe('deprecation warnings', () => {
      const deprecationWarning = (api: string) =>
        expect.stringContaining(`[Deprecated] ${api} is deprecated`);

      it('does not log a deprecation warning when #fetchStaticState and #hydrateStaticState are used', async () => {
        const staticState = await engineDefinition.fetchStaticState();
        await engineDefinition.hydrateStaticState({searchAction: staticState.searchAction});

        expect(mockedLoggerWarn).not.toHaveBeenCalledWith(expect.stringContaining('[Deprecated]'));
      });

      it('logs a deprecation warning once when #build is called', async () => {
        await engineDefinition.build();
        await engineDefinition.build();

        expect(
          mockedLoggerWarn.mock.calls.filter(([message]) => String(message).includes('`build`'))
        ).toHaveLength(1);
        expect(mockedLoggerWarn).toHaveBeenCalledWith(
          '[Deprecated] `build` is deprecated and will be removed in Headless v4. Use `fetchStaticState()` instead.'
        );
      });

      it('logs a deprecation warning when #fetchStaticState.fromBuildResult is called', async () => {
        const buildResult = await engineDefinition.build();
        await engineDefinition.fetchStaticState.fromBuildResult({buildResult});

        expect(mockedLoggerWarn).toHaveBeenCalledWith(
          deprecationWarning('`fetchStaticState.fromBuildResult`')
        );
      });

      it('logs a deprecation warning when #hydrateStaticState.fromBuildResult is called', async () => {
        const staticState = await engineDefinition.fetchStaticState();
        const buildResult = await engineDefinition.build();
        await engineDefinition.hydrateStaticState.fromBuildResult({
          buildResult,
          searchAction: staticState.searchAction,
        });

        expect(mockedLoggerWarn).toHaveBeenCalledWith(
          deprecationWarning('`hydrateStaticState.fromBuildResult`')
        );
      });

      it('logs a deprecation warning when the #extend build option is used', async () => {
        await engineDefinition.build({extend: (options) => options});

        expect(mockedLoggerWarn).toHaveBeenCalledWith(
          deprecationWarning('The `extend` build option')
        );
      });

      it('logs a deprecation warning when #setNavigatorContextProvider is called', () => {
        engineDefinition.setNavigatorContextProvider(mockNavigatorContextProvider);

        expect(mockedLoggerWarn).toHaveBeenCalledWith(
          deprecationWarning('`setNavigatorContextProvider`')
        );
      });

      it('logs a deprecation warning when #getAccessToken is called', () => {
        engineDefinition.getAccessToken();

        expect(mockedLoggerWarn).toHaveBeenCalledWith(deprecationWarning('`getAccessToken`'));
      });

      it('logs a deprecation warning when #setAccessToken is called', () => {
        engineDefinition.setAccessToken('token');

        expect(mockedLoggerWarn).toHaveBeenCalledWith(deprecationWarning('`setAccessToken`'));
      });
    });

    describe('when forwardedFor is not set in navigator context provider', () => {
      it('should log a warning', async () => {
        const navigatorContextProviderWithoutForwardedFor = buildMockNavigatorContextProvider({
          forwardedFor: undefined,
        });

        engineDefinition.setNavigatorContextProvider(navigatorContextProviderWithoutForwardedFor);
        await engineDefinition.fetchStaticState();

        expect(mockedLoggerWarn).toHaveBeenCalledWith(
          "[WARNING] Unable to set x-forwarded-for header. Make sure to set the 'forwardedFor' property in the navigator context provider."
        );

        mockedLoggerWarn.mockRestore();
      });
    });

    describe('when forwardedFor is set in navigator context provider', () => {
      it('should not log a warning', async () => {
        const navigatorContextProviderWithForwardedFor = buildMockNavigatorContextProvider({
          forwardedFor: '127.0.0.1',
        });

        engineDefinition.setNavigatorContextProvider(navigatorContextProviderWithForwardedFor);
        await engineDefinition.fetchStaticState();

        expect(mockedLoggerWarn).not.toHaveBeenCalledWith(
          expect.stringContaining('Unable to set x-forwarded-for header')
        );

        mockedLoggerWarn.mockRestore();
      });
    });

    describe('when the definition has no navigator context provider', () => {
      function defineSearchEngineWithoutNavigatorContext() {
        return defineSearchEngine({
          configuration: {
            ...buildSampleSearchEngineConfiguration(testSampleCredentials),
            analytics: {enabled: false},
          },
          controllers: {},
        });
      }

      it('should log a warning that names the supported options', async () => {
        await defineSearchEngineWithoutNavigatorContext().build();

        expect(mockedLoggerWarn).toHaveBeenCalledWith(
          '[WARNING] Missing navigator context in server-side code. Pass a per-request `navigatorContext` to fetchStaticState() and hydrateStaticState(), or a `navigatorContextProvider` to defineSearchEngine().'
        );
      });

      it('should not warn when extend sets a navigator context provider', async () => {
        await defineSearchEngineWithoutNavigatorContext().build({
          extend: (options) => ({
            ...options,
            navigatorContextProvider: buildMockNavigatorContextProvider(),
          }),
        });

        expect(mockedLoggerWarn).not.toHaveBeenCalledWith(
          expect.stringContaining('Missing navigator context')
        );
      });

      it('should not warn when a per-request navigator context is passed', async () => {
        await defineSearchEngineWithoutNavigatorContext().build({
          navigatorContext: buildMockNavigatorContext(),
        });

        expect(mockedLoggerWarn).not.toHaveBeenCalledWith(
          expect.stringContaining('Missing navigator context')
        );
      });
    });

    it('should not warn about a missing navigator context when the definition has a navigatorContextProvider', async () => {
      await engineDefinition.build();

      expect(mockedLoggerWarn).not.toHaveBeenCalledWith(
        expect.stringContaining('Missing navigator context')
      );
    });

    describe('x-forwarded-for header', () => {
      let forwardedForPerSearchRequest: (string | null)[];

      beforeEach(() => {
        forwardedForPerSearchRequest = [];
        vi.stubGlobal(
          'fetch',
          vi.fn(async (url: string, init: RequestInit) => {
            if (url.includes('/rest/search/v2')) {
              forwardedForPerSearchRequest.push(new Headers(init.headers).get('x-forwarded-for'));
            }
            return new Response(JSON.stringify(buildMockSearchResponse()), {
              headers: {'Content-Type': 'application/json'},
            });
          })
        );
      });

      afterEach(() => {
        vi.unstubAllGlobals();
      });

      it('should send the x-forwarded-for header of each request', async () => {
        engineDefinition.setNavigatorContextProvider(
          buildMockNavigatorContextProvider({forwardedFor: '1.1.1.1'})
        );
        await engineDefinition.fetchStaticState();

        engineDefinition.setNavigatorContextProvider(
          buildMockNavigatorContextProvider({forwardedFor: '2.2.2.2'})
        );
        await engineDefinition.fetchStaticState();

        expect(forwardedForPerSearchRequest).toEqual(['1.1.1.1', '2.2.2.2']);
      });

      it('should send the x-forwarded-for header of the navigator context set through extend', async () => {
        engineDefinition.setNavigatorContextProvider(
          buildMockNavigatorContextProvider({forwardedFor: '1.1.1.1'})
        );
        const buildResult = await engineDefinition.build({
          extend: (options) => ({
            ...options,
            navigatorContextProvider: buildMockNavigatorContextProvider({forwardedFor: '3.3.3.3'}),
          }),
        });
        await engineDefinition.fetchStaticState.fromBuildResult({buildResult});

        expect(forwardedForPerSearchRequest).toEqual(['3.3.3.3']);
      });

      describe('with a per-request navigator context', () => {
        beforeEach(() => {
          engineDefinition.setNavigatorContextProvider(
            buildMockNavigatorContextProvider({forwardedFor: '1.1.1.1'})
          );
        });

        it('should send the x-forwarded-for header of the per-request navigator context', async () => {
          await engineDefinition.fetchStaticState({
            navigatorContext: buildMockNavigatorContext({forwardedFor: '4.4.4.4'}),
          });

          expect(forwardedForPerSearchRequest).toEqual(['4.4.4.4']);
        });

        it('should keep the definition navigator context provider for later requests', async () => {
          await engineDefinition.fetchStaticState({
            navigatorContext: buildMockNavigatorContext({forwardedFor: '4.4.4.4'}),
          });
          await engineDefinition.fetchStaticState();

          expect(forwardedForPerSearchRequest).toEqual(['4.4.4.4', '1.1.1.1']);
        });

        it('should send each concurrent request its own x-forwarded-for header', async () => {
          await Promise.all([
            engineDefinition.fetchStaticState({
              navigatorContext: buildMockNavigatorContext({forwardedFor: '5.5.5.5'}),
            }),
            engineDefinition.fetchStaticState({
              navigatorContext: buildMockNavigatorContext({forwardedFor: '6.6.6.6'}),
            }),
          ]);

          expect(forwardedForPerSearchRequest.toSorted()).toEqual(['5.5.5.5', '6.6.6.6']);
        });

        it('should prefer the per-request navigator context over the one set through extend', async () => {
          const buildResult = await engineDefinition.build({
            extend: (options) => ({
              ...options,
              navigatorContextProvider: buildMockNavigatorContextProvider({
                forwardedFor: '3.3.3.3',
              }),
            }),
            navigatorContext: buildMockNavigatorContext({forwardedFor: '4.4.4.4'}),
          });
          await engineDefinition.fetchStaticState.fromBuildResult({buildResult});

          expect(forwardedForPerSearchRequest).toEqual(['4.4.4.4']);
        });
      });
    });

    describe('with a static state', () => {
      let staticState: StaticState;
      beforeEach(async () => {
        const fetchStaticState = vi.mocked(engineDefinition.fetchStaticState);
        staticState = await fetchStaticState();
      });

      it('hydrates engine', async () => {
        const hydrateStaticState = vi.mocked(engineDefinition.hydrateStaticState);
        const hydratedState = await hydrateStaticState(staticState);
        expect(hydratedState.engine.state.configuration.organizationId).toEqual(
          buildSampleSearchEngineConfiguration(testSampleCredentials).organizationId
        );
        expect(getResultsPerPage(hydratedState)).toBe(defaultNumberOfResults);
      });

      it('hydrates engine with the per-request navigator context', async () => {
        const hydratedState = await engineDefinition.hydrateStaticState({
          ...staticState,
          navigatorContext: buildMockNavigatorContext({forwardedFor: '4.4.4.4'}),
        });

        expect(hydratedState.engine.navigatorContext.forwardedFor).toBe('4.4.4.4');
      });
    });

    describe('with a buildResult that has a customized numberOfResults', () => {
      const newNumberOfResults = 6;

      async function fetchBuildResultWithNewNumberOfResults() {
        const build = vi.mocked(engineDefinition.build);
        const buildResult = await build();
        const {registerNumberOfResults} = loadPaginationActions(buildResult.engine);
        buildResult.engine.dispatch(registerNumberOfResults(newNumberOfResults));
        expect(getResultsPerPage(buildResult)).toBe(newNumberOfResults);
        return buildResult;
      }

      it('fetches initial state of engine from build result', async () => {
        const fetchStaticState = vi.mocked(engineDefinition.fetchStaticState);
        const staticState = await fetchStaticState.fromBuildResult({
          buildResult: await fetchBuildResultWithNewNumberOfResults(),
        });
        expect(staticState).toBeTruthy();
        expect(getResultsPerPage(staticState)).toBe(newNumberOfResults);
      });

      describe('with the default static state', () => {
        let staticState: StaticState;
        beforeEach(async () => {
          const fetchStaticState = vi.mocked(engineDefinition.fetchStaticState);
          staticState = await fetchStaticState();
        });

        it('hydrates engine from build result', async () => {
          const hydrateStaticState = vi.mocked(engineDefinition.hydrateStaticState);
          const buildResult = await fetchBuildResultWithNewNumberOfResults();
          const hydratedState = await hydrateStaticState.fromBuildResult({
            buildResult: buildResult,
            searchAction: staticState.searchAction,
          });
          expect(getResultsPerPage(hydratedState)).toBe(newNumberOfResults);
        });
      });
    });

    describe('access token management', () => {
      it('#getAccessToken should return the access token', () => {
        expect(engineDefinition.getAccessToken()).toBe(
          buildSampleSearchEngineConfiguration(testSampleCredentials).accessToken
        );
      });

      it('#setAccessToken should update the access token', () => {
        engineDefinition.setAccessToken('new-access-token');
        expect(engineDefinition.getAccessToken()).toBe('new-access-token');
      });
    });
  });
});
