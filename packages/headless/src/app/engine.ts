/* eslint-disable @typescript-eslint/no-explicit-any */
import type {Relay} from '@coveo/relay';
import type {
  Dispatch,
  Middleware,
  Reducer,
  ReducersMapObject,
  StateFromReducersMapObject,
  ThunkDispatch,
  UnknownAction,
  Unsubscribe,
} from '@reduxjs/toolkit';
import type {Logger} from 'pino';
import {getRelayInstanceFromState} from '../api/analytics/analytics-relay-client.js';
import {answerApi} from '../api/knowledge/stream-answer-api.js';
import {
  disableAnalytics,
  enableAnalytics,
  type UpdateAnalyticsConfigurationActionCreatorPayload,
  updateAnalyticsConfiguration,
  updateBasicConfiguration,
} from '../features/configuration/configuration-actions.js';
import type {
  ConfigurationState,
  CoreConfigurationState,
} from '../features/configuration/configuration-state.js';
import {versionReducer as version} from '../features/debug/version-slice.js';
import type {SearchParametersState} from '../state/search-app-state.js';
import {doNotTrack} from '../utils/utils.js';
import {analyticsMiddleware} from './analytics-middleware.js';
import {configuration} from './common-reducers.js';
import {type EngineConfiguration, getRenewAccessToken} from './engine-configuration.js';
import {instantlyCallableThunkActionMiddleware} from './instantly-callable-middleware.js';
import {createGenerateAnswerListener} from './listener-middleware/generate-answer-listener-middleware.js';
import type {LoggerOptions} from './logger.js';
import {logActionErrorMiddleware} from './logger-middlewares.js';
import {
  getNavigatorContext,
  type NavigatorContext,
  type NavigatorContextProvider,
} from './navigator-context-provider.js';
import {createReducerManager, type ReducerManager} from './reducer-manager.js';
import {createRenewAccessTokenMiddleware} from './renew-access-token-middleware.js';
import {stateKey} from './state-key.js';
import {type CoreExtraArguments, configureStore, type Store} from './store.js';
import type {ThunkExtraArguments} from './thunk-extra-arguments.js';

export type CoreState<Configuration extends CoreConfigurationState = CoreConfigurationState> = {
  configuration: Configuration;
  version: string;
} & Partial<SearchParametersState>;

type EngineDispatch<State, ExtraArguments extends ThunkExtraArguments> = ThunkDispatch<
  State,
  ExtraArguments,
  UnknownAction
> &
  Dispatch<UnknownAction>;

export interface CoreEngine<
  State extends object = {},
  ExtraArguments extends ThunkExtraArguments = ThunkExtraArguments,
  Configuration extends CoreConfigurationState = CoreConfigurationState,
> {
  /**
   * Dispatches an action directly. This is the only way to trigger a state change.
   * Each headless controller dispatches its own actions.
   *
   * @param action An action supported by the headless engine.
   *
   * @returns For convenience, the action object that was just dispatched.
   */
  dispatch: EngineDispatch<State & CoreState<Configuration>, ExtraArguments>;
  /**
   * Adds a change listener. It will be called any time an action is
   * dispatched, and some part of the state tree may potentially have changed.
   * You may then access the new `state`.
   *
   * @param listener A callback to be invoked on every dispatch.
   * @returns A function to remove this change listener.
   */
  subscribe(listener: () => void): Unsubscribe;
  /**
   * The complete headless state tree.
   */
  state: State & CoreState<Configuration>;
  /**
   * The Relay instance used by Headless.
   */
  relay: Relay;
  /**
   * The redux store.
   */
  store: Store;
  /**
   * The logger instance used by headless.
   * */
  logger: Logger;
  /**
   * Adds the specified reducers to the store.
   *
   * @param reducers - An object containing the reducers to attach to the engine.
   */
  addReducers(reducers: ReducersMapObject): void;
  /**
   * Enable analytics tracking
   */
  enableAnalytics(): void;
  /**
   * Disable analytics tracking
   */
  disableAnalytics(): void;
  /**
   * The navigator context (referer, location, UserAgent)
   */
  navigatorContext: NavigatorContext;
}

export type CoreEngineNext<
  State extends object = {},
  ExtraArguments extends ThunkExtraArguments = ThunkExtraArguments,
  Configuration extends CoreConfigurationState = CoreConfigurationState,
> = Omit<CoreEngine<State, ExtraArguments>, 'state' | 'store'> & {
  /**
   * The readonly internal state of the headless engine.
   *
   * @internal
   */
  readonly [stateKey]: State & CoreState<Configuration>;

  /**
   * The readonly global headless engine configuration
   */
  readonly configuration: Configuration;
};

export interface EngineOptions<Reducers extends ReducersMapObject> extends ExternalEngineOptions<
  StateFromReducersMapObject<Reducers>
> {
  /**
   * Map object of reducers.
   * A reducer is a pure function that takes the previous state and an action, and returns the next state.
   * ```
   * (previousState, action) => nextState
   * ```
   * [Redux documentation on reducers.](https://redux.js.org/glossary#reducer)
   */
  reducers: Reducers;
  /**
   * An optional cross reducer (aka: root reducer) that can be combined with the slice reducers.
   *
   * [Redux documentation on root reducers.](https://redux.js.org/usage/structuring-reducers/beyond-combinereducers)
   */
  crossReducer?: Reducer;
}

export interface ExternalEngineOptions<State extends object> {
  /**
   * The global headless engine configuration options.
   */
  configuration: EngineConfiguration;

  /**
   * The initial headless state.
   * You may optionally specify it to hydrate the state
   * from the server in universal apps, or to restore a previously serialized
   * user session.
   */
  preloadedState?: State;
  /**
   * List of additional middlewares.
   * A middleware is a higher-order function that composes a dispatch function to return a new dispatch function.
   * It is useful for logging actions, performing side effects like routing, or turning an asynchronous API call into a series of synchronous actions.
   *
   * @example
   * ```
   * type MiddlewareAPI = { dispatch: Dispatch, getState: () => State }
   * type Middleware = (api: MiddlewareAPI) => (next: Dispatch) => Dispatch
   * ```
   * [Redux documentation on middlewares.](https://redux.js.org/glossary#middleware)
   */
  middlewares?: Middleware<{}, State>[];
  /**
   * The logger options.
   */
  loggerOptions?: LoggerOptions;
  /**
   * An optional function returning navigation context. (referer, location, UserAgent)
   */
  navigatorContextProvider?: NavigatorContextProvider;
}

function getUpdateAnalyticsConfigurationPayload(
  configuration: EngineConfiguration,
  logger: Logger
): UpdateAnalyticsConfigurationActionCreatorPayload | null {
  const {analytics} = configuration;
  const {analyticsClientMiddleware: _, disableBrowserPrivacySignals, ...payload} = analytics ?? {};

  const payloadWithURL = {
    ...payload,
    ...(analytics?.proxyBaseUrl && {
      apiBaseUrl: analytics.proxyBaseUrl,
      nexApiBaseUrl: analytics.proxyBaseUrl,
    }),
  };

  // TODO KIT-2844
  const browserPrivacyGateApplies = payloadWithURL.analyticsMode !== 'next';
  const privacySignalsOverridden =
    payloadWithURL.analyticsMode === 'legacy' && disableBrowserPrivacySignals === true;

  if (browserPrivacyGateApplies && doNotTrack() && !privacySignalsOverridden) {
    logger.info('Analytics disabled since doNotTrack is active.');
    return {
      ...payloadWithURL,
      enabled: false,
    };
  }

  if (
    browserPrivacyGateApplies &&
    doNotTrack() &&
    privacySignalsOverridden &&
    payloadWithURL.enabled !== false
  ) {
    logger.warn(
      'Browser privacy signals (Do Not Track and Global Privacy Control) are present but are being ignored because analytics.disableBrowserPrivacySignals is set to true. Legacy analytics events will be sent, and your integration is responsible for privacy compliance.'
    );
  }

  return payloadWithURL;
}

const coveoUAOnlyAnalyticsOptions = [
  'analyticsClientMiddleware',
  'anonymous',
  'disableBrowserPrivacySignals',
] as const;
const checkedAnalyticsConfigurations = new WeakSet<object>();
const analyticsConfigurationSources = new WeakMap<object, object>();

/**
 * Links a copy of an analytics configuration to the configuration it was made from, so that the Coveo UA-only
 * analytics options check treats both as one. Server-side rendering code uses it for the per-request copies it derives
 * from an engine definition's configuration.
 */
export function linkAnalyticsConfigurationCopy<T extends object>(
  copy: T,
  source: object | undefined
): T {
  if (source) {
    analyticsConfigurationSources.set(copy, source);
  }
  return copy;
}

/**
 * Warns once per analytics configuration object, so that server-side rendering code, which builds an engine per
 * request from the same engine definition, logs the warning once per definition.
 */
function warnIfCoveoUAOnlyAnalyticsOptionsAreIgnored(
  configuration: EngineConfiguration,
  logger: Logger
) {
  const {analytics} = configuration;
  if (!analytics) {
    return;
  }
  const key = analyticsConfigurationSources.get(analytics) ?? analytics;
  if (checkedAnalyticsConfigurations.has(key)) {
    return;
  }
  checkedAnalyticsConfigurations.add(key);
  if (analytics.analyticsMode === 'legacy') {
    return;
  }

  const ignoredOptions = coveoUAOnlyAnalyticsOptions
    .filter((option) => analytics[option] !== undefined)
    .map((option) => `analytics.${option}`);
  if (!ignoredOptions.length) {
    return;
  }

  const lastOption = ignoredOptions.pop();
  const isPlural = ignoredOptions.length > 0;
  const optionList = isPlural ? `${ignoredOptions.join(', ')} and ${lastOption}` : lastOption;
  logger.warn(
    `[Warning] Event Protocol ignores the ${optionList} option${isPlural ? 's' : ''}, which only Coveo UA uses. If you use Coveo UA, set analytics.analyticsMode to 'legacy'; otherwise, remove ${isPlural ? 'them' : 'it'}.`
  );
}

export function buildEngine<
  Reducers extends ReducersMapObject,
  ExtraArguments extends ThunkExtraArguments,
>(
  options: EngineOptions<Reducers>,
  thunkExtraArguments: ExtraArguments
): CoreEngine<
  StateFromReducersMapObject<Reducers>,
  CoreExtraArguments & ExtraArguments,
  ConfigurationState
> {
  const reducers = {
    ...options.reducers,
    configuration,
    version,
  };
  const engine = buildCoreEngine({...options, reducers}, thunkExtraArguments, configuration);
  warnIfCoveoUAOnlyAnalyticsOptionsAreIgnored(options.configuration, engine.logger);
  const {accessToken, environment, organizationId} = options.configuration;

  engine.dispatch(
    updateBasicConfiguration({
      accessToken,
      environment: environment ?? 'prod',
      organizationId,
    })
  );

  const analyticsPayload = getUpdateAnalyticsConfigurationPayload(
    options.configuration,
    engine.logger
  );
  if (analyticsPayload) {
    engine.dispatch(updateAnalyticsConfiguration(analyticsPayload));
  }

  return engine;
}

export function buildCoreEngine<
  Reducers extends ReducersMapObject,
  ExtraArguments extends ThunkExtraArguments,
  Configuration extends CoreConfigurationState,
>(
  options: EngineOptions<Reducers>,
  thunkExtraArguments: ExtraArguments,
  configurationReducer: Reducer<Configuration>
): CoreEngine<StateFromReducersMapObject<Reducers>, ExtraArguments, Configuration> {
  const {reducers, navigatorContextProvider} = options;
  const reducerManager = createReducerManager(
    {...reducers, configurationReducer},
    options.preloadedState ?? {}
  );
  if (options.crossReducer) {
    reducerManager.addCrossReducer(options.crossReducer);
  }
  const logger = thunkExtraArguments.logger;
  let hasWarnedAboutCaptureWithoutClientId = false;
  const getCheckedNavigatorContext = (relay: Relay) => {
    const navigatorContext = getNavigatorContext(relay, navigatorContextProvider);
    if (
      !hasWarnedAboutCaptureWithoutClientId &&
      engine.state.configuration.analytics.enabled &&
      navigatorContext.capture === true &&
      !navigatorContext.clientId?.trim()
    ) {
      hasWarnedAboutCaptureWithoutClientId = true;
      logger.warn(
        'The navigator context sets capture to true but has no clientId, so requests are sent with capture set to false. Make the navigatorContextProvider return capture: false until a clientId is available.'
      );
    }
    return navigatorContext;
  };
  const thunkExtraArgumentsWithRelay: CoreExtraArguments & ExtraArguments = {
    ...thunkExtraArguments,
    get relay() {
      return getRelayInstanceFromState(engine.state, navigatorContextProvider);
    },
    get navigatorContext() {
      return getCheckedNavigatorContext(this.relay);
    },
  };
  const store = createStore(options, thunkExtraArgumentsWithRelay, reducerManager);

  const engine = {
    addReducers(reducers: ReducersMapObject) {
      if (reducerManager.containsAll(reducers)) {
        return;
      }

      reducerManager.add(reducers);
      store.replaceReducer(reducerManager.combinedReducer);
    },

    dispatch: store.dispatch,

    subscribe: store.subscribe,

    enableAnalytics() {
      store.dispatch(enableAnalytics());
    },

    disableAnalytics() {
      store.dispatch(disableAnalytics());
    },

    get state() {
      return store.getState();
    },

    get relay() {
      return getRelayInstanceFromState(this.state, navigatorContextProvider);
    },

    get navigatorContext() {
      return getCheckedNavigatorContext(this.relay);
    },

    logger,

    store,
  };
  return engine;
}

function createStore<Reducers extends ReducersMapObject, ExtraArguments extends CoreExtraArguments>(
  options: EngineOptions<Reducers>,
  thunkExtraArguments: ExtraArguments,
  reducerManager: ReducerManager
) {
  const {preloadedState, configuration} = options;
  const name = configuration.name || 'coveo-headless';
  const middlewares = createMiddleware(
    options,
    thunkExtraArguments.logger,
    () => thunkExtraArguments.navigatorContext
  );

  return configureStore({
    preloadedState,
    reducer: reducerManager.combinedReducer,
    middlewares,
    thunkExtraArguments,
    name,
  });
}

function createMiddleware<Reducers extends ReducersMapObject>(
  options: EngineOptions<Reducers>,
  logger: Logger,
  getNavigatorContext: () => NavigatorContext
) {
  const renewTokenMiddleware = createRenewAccessTokenMiddleware(
    logger,
    getRenewAccessToken(options.configuration)
  );
  const generateAnswerListener = createGenerateAnswerListener({
    getNavigatorContext,
  });

  return [
    instantlyCallableThunkActionMiddleware,
    renewTokenMiddleware,
    logActionErrorMiddleware(logger),
    analyticsMiddleware,
  ].concat(answerApi.middleware, generateAnswerListener.middleware, options.middlewares || []);
}

export const nextAnalyticsUsageWithServiceFeatureWarning =
  '[Warning] A component from the Coveo Headless library has been instantiated with the Analytics Mode: "Next".\n' +
  'However, this mode is not available for Coveo for Service features, and this configuration may not work as expected.\n' +
  'Please switch back to the "legacy" analytics mode to ensure proper functionality.\n' +
  'For more information, refer to the documentation: https://docs.coveo.com/en/o3r90189/build-a-search-ui/event-protocol';

export function warnIfUsingNextAnalyticsModeForServiceFeature(analyticsMode: 'next' | 'legacy') {
  if (analyticsMode === 'next') {
    console.warn(nextAnalyticsUsageWithServiceFeatureWarning);
  }
}
