import {createAction, createReducer, type StateFromReducersMapObject} from '@reduxjs/toolkit';
import type {AnalyticsClientSendEventHook} from 'coveo.analytics';
import * as Store from '../app/store.js';
import {updateAnalyticsConfiguration} from '../features/configuration/configuration-actions.js';
import {buildMockNavigatorContextProvider} from '../test/mock-navigator-context-provider.js';
import {buildMockThunkExtraArguments} from '../test/mock-thunk-extra-arguments.js';
import {configuration} from './common-reducers.js';
import {
  buildEngine,
  type CoreEngine,
  type EngineOptions,
  linkAnalyticsConfigurationCopy,
} from './engine.js';
import {type EngineConfiguration} from './engine-configuration.js';

import {testSampleCredentials} from '../test/sample-credentials.js';
vi.mock(import('pino'), async (importOriginal) => {
  const mod = await importOriginal(); // type is inferred
  return {
    ...mod,
    info: vi.fn(),
    error: vi.fn(),
    warn: vi.fn(),
    debug: vi.fn(),
  };
});

describe('engine', () => {
  let options: EngineOptions<{}>;
  let organizationId: string;

  function initEngine() {
    const thunkArguments = buildMockThunkExtraArguments();
    return buildEngine(options, thunkArguments);
  }

  beforeEach(() => {
    organizationId = 'orgId';
    options = {
      configuration: {
        accessToken: 'token',
        environment: 'hipaa',
        organizationId,
      },
      reducers: {},
    };
  });

  it('registers the basic configuration', () => {
    const {accessToken, environment, organizationId} = options.configuration;
    const engine = initEngine();
    expect(engine.state.configuration.accessToken).toBe(accessToken);
    expect(engine.state.configuration.environment).toBe(environment);
    expect(engine.state.configuration.organizationId).toBe(organizationId);
    expect(engine.state.configuration.analytics.apiBaseUrl).toBeUndefined();
    expect(engine.state.configuration.search.apiBaseUrl).toBeUndefined();
  });

  it('when no reducers are specified, still registers the basic configuration correctly', () => {
    options.reducers = {};
    const {accessToken, environment, organizationId} = options.configuration;
    const engine = initEngine();
    expect(engine.state.configuration.accessToken).toBe(accessToken);
    expect(engine.state.configuration.environment).toBe(environment);
    expect(engine.state.configuration.organizationId).toBe(organizationId);
    expect(engine.state.configuration.analytics.apiBaseUrl).toBeUndefined();
    expect(engine.state.configuration.search.apiBaseUrl).toBeUndefined();
  });

  it('registers the analytics configuration if specified', () => {
    options.configuration.analytics = {
      analyticsMode: 'next',
      anonymous: true,
      deviceId: 'deviceId',
      documentLocation: 'https://example.com/documentLocation',
      enabled: true,
      originLevel2: 'originLevel2',
      originLevel3: 'originLevel3',
      originContext: 'originContext',
      proxyBaseUrl: 'https://example.com/analytics',
      trackingId: 'trackingId',
      source: {
        '@coveo/atomic': '1.0.0',
        '@coveo/quantic': '1.0.0',
      },
      userDisplayName: 'userDisplayName',
    };

    const engine = initEngine();

    const {analytics} = engine.state.configuration;
    const {proxyBaseUrl, ...restOfAnalyticsConfiguration} = options.configuration.analytics;

    expect(analytics).toEqual({
      ...restOfAnalyticsConfiguration,
      apiBaseUrl: proxyBaseUrl,
    });
  });

  it('should not throw an error if trackingId is not set in the analytics configuration and analyticsMode is next', () => {
    options.configuration.analytics = {analyticsMode: 'next'};
    delete options.configuration.analytics.trackingId;
    const engine = initEngine();

    const {analytics} = engine.state.configuration;
    expect(analytics.enabled).toBe(true);
    expect(analytics.trackingId).toBeUndefined();
  });

  it('calling #enableAnalytics sets #analytics.enabled to true', () => {
    options.configuration.analytics = {enabled: false};
    const engine = initEngine();

    engine.enableAnalytics();

    const {analytics} = engine.state.configuration;
    expect(analytics.enabled).toBe(true);
  });

  it('calling #disableAnalytics sets #analytics.enabled to false', () => {
    options.configuration.analytics = {enabled: true};
    const engine = initEngine();

    engine.disableAnalytics();

    const {analytics} = engine.state.configuration;
    expect(analytics.enabled).toBe(false);
  });

  it("when name is specified in the config, the engine's store name is initialized with the config's value", () => {
    options.configuration.name = 'myEngine';
    const spy = vi.spyOn(Store, 'configureStore');
    initEngine();

    expect(spy).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'myEngine',
      })
    );
  });

  it("when no name is specified, the engine's store name is initialized to the default value: 'coveo-headless'", () => {
    const spy = vi.spyOn(Store, 'configureStore');
    initEngine();

    expect(spy).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'coveo-headless',
      })
    );
  });

  it('when calling addReducers and all keys already exist, it does not update state', () => {
    options.reducers = {configuration};
    const engine = initEngine();

    const stateListener = vi.fn();

    engine.subscribe(stateListener);
    engine.addReducers({configuration});

    expect(stateListener).not.toHaveBeenCalled();
  });

  describe('with preloaded state', () => {
    const testAction = createAction('increment');
    const testReducer = createReducer(0, (builder) =>
      builder.addCase(testAction, (value) => value + 1)
    );
    const reducers = {testReducer};
    let preloadedState: StateFromReducersMapObject<typeof reducers>;

    beforeEach(() => {
      const temporaryEngine = buildEngine(
        {
          configuration: {...testSampleCredentials},
          reducers: {testReducer},
        },
        buildMockThunkExtraArguments()
      );
      temporaryEngine.dispatch(testAction());
      preloadedState = temporaryEngine.state;
    });

    describe('with all needed reducers', () => {
      let resumedEngine: CoreEngine<typeof preloadedState>;
      beforeEach(() => {
        resumedEngine = buildEngine(
          {
            configuration: {...testSampleCredentials},
            preloadedState,
            reducers,
          },
          buildMockThunkExtraArguments()
        );
      });

      it('should be able to resume the preloaded state', () => {
        resumedEngine.dispatch(testAction());
        expect(resumedEngine.state.testReducer).toEqual(2);
      });
    });

    it('should use the configured environment over the preloaded one', () => {
      const hipaaEngine = buildEngine(
        {
          configuration: {...testSampleCredentials, environment: 'hipaa'},
          reducers,
        },
        buildMockThunkExtraArguments()
      );
      const resumedEngine = buildEngine(
        {
          configuration: {...testSampleCredentials, environment: undefined},
          preloadedState: hipaaEngine.state,
          reducers,
        },
        buildMockThunkExtraArguments()
      );

      expect(resumedEngine.state.configuration.environment).toBe('prod');
    });

    describe('with a missing reducer', () => {
      let resumedEngine: CoreEngine<Partial<typeof preloadedState>>;
      beforeEach(() => {
        resumedEngine = buildEngine(
          {
            configuration: {...testSampleCredentials},
            preloadedState,
            reducers: {},
          },
          buildMockThunkExtraArguments()
        );
      });

      it('should have the preloaded state', () => {
        expect(resumedEngine.state.testReducer).toEqual(1);
      });

      it("should not update the missing reducer's state when an action from the missing reducer is dispatched", () => {
        resumedEngine.dispatch(testAction());
        expect(resumedEngine.state.testReducer).toEqual(1);
      });

      describe('after adding the missing reducer', () => {
        beforeEach(() => {
          resumedEngine.addReducers(reducers);
        });

        it('should not reset the state', () => {
          expect(resumedEngine.state.testReducer).toEqual(1);
        });

        it('should update the preloaded state after dispatching an action', () => {
          resumedEngine.dispatch(testAction());
          expect(resumedEngine.state.testReducer).toEqual(2);
        });
      });
    });
  });

  it('should exposes a Relay instance', () => {
    const engine = initEngine();
    expect(engine.relay).toBeDefined();
  });

  it('should return the exact same instance of Relay if the state has not changed between two calls to engine.relay', () => {
    const engine = initEngine();
    expect(engine.relay).toBe(engine.relay);
  });

  it('should return a new instance of Relay if the state has changed', () => {
    const engine = initEngine();
    const oldRelay = engine.relay;
    engine.dispatch(updateAnalyticsConfiguration({trackingId: 'newTrackingId'}));
    expect(engine.relay).not.toBe(oldRelay);
  });

  describe('navigatorContext', () => {
    it('given nodejs environment, it returns falsy values', () => {
      const engine = initEngine();
      expect(engine.navigatorContext).toEqual({
        referrer: null,
        userAgent: null,
        location: null,
        clientId: '',
      });
    });

    it('given custom context provider, it returns the values from the custom provider', () => {
      const customProvider = buildMockNavigatorContextProvider({
        clientId: 'b6ab9151-5886-48b5-b254-a381ed8f8a91',
        location: 'http://example.com/',
        referrer: 'http://example.com/referrer',
        userAgent: 'Mozilla/5.0',
        capture: true,
        forwardedFor: '203.0.113.195',
      });

      options.navigatorContextProvider = customProvider;

      const engine = initEngine();
      expect(engine.navigatorContext).toEqual(customProvider());
    });

    it('given custom context provider, it truncates long urls', () => {
      const urlLimit = 1024;
      const longUrl = 'a'.repeat(urlLimit * 2);

      const customProvider = buildMockNavigatorContextProvider({
        clientId: 'b6ab9151-5886-48b5-b254-a381ed8f8a91',
        location: longUrl,
        referrer: longUrl,
        userAgent: 'Mozilla/5.0',
      });

      options.navigatorContextProvider = customProvider;

      const engine = initEngine();
      const context = engine.navigatorContext;

      expect(context.location).toHaveLength(urlLimit);
      expect(context.referrer).toHaveLength(urlLimit);
    });

    describe('when the custom provider sets #capture without a #clientId', () => {
      function initEngineWithProvider(context: {clientId: string; capture?: boolean}) {
        options.navigatorContextProvider = buildMockNavigatorContextProvider(context);
        const engine = initEngine();
        const warn = vi.spyOn(engine.logger, 'warn');
        return {engine, warn};
      }

      it.each([
        {title: 'empty', clientId: ''},
        {title: 'blank', clientId: '  '},
      ])('when #clientId is $title and #capture is true, warns once', ({clientId}) => {
        const {engine, warn} = initEngineWithProvider({clientId, capture: true});

        void engine.navigatorContext;
        void engine.navigatorContext;

        expect(warn).toHaveBeenCalledTimes(1);
      });

      it.each([
        {title: 'false', capture: false},
        {title: 'undefined', capture: undefined},
      ])('when #clientId is empty and #capture is $title, does not warn', ({capture}) => {
        const {engine, warn} = initEngineWithProvider({clientId: '', capture});

        void engine.navigatorContext;

        expect(warn).not.toHaveBeenCalled();
      });

      it('when analytics are disabled and #capture is true, does not warn', () => {
        options.configuration.analytics = {enabled: false};
        const {engine, warn} = initEngineWithProvider({
          clientId: 'b6ab9151-5886-48b5-b254-a381ed8f8a91',
          capture: true,
        });

        void engine.navigatorContext;

        expect(warn).not.toHaveBeenCalled();
      });

      it('when #clientId is set and #capture is true, does not warn', () => {
        const {engine, warn} = initEngineWithProvider({
          clientId: 'b6ab9151-5886-48b5-b254-a381ed8f8a91',
          capture: true,
        });

        void engine.navigatorContext;

        expect(warn).not.toHaveBeenCalled();
      });
    });
  });

  describe('when a Coveo UA-only analytics option is set', () => {
    const middleware: AnalyticsClientSendEventHook = (_, payload) => payload;

    function initEngineWithAnalytics(analytics: EngineConfiguration['analytics']) {
      const thunkArguments = buildMockThunkExtraArguments();
      const warn = vi.spyOn(thunkArguments.logger, 'warn');
      buildEngine(
        {...options, configuration: {...options.configuration, analytics}},
        thunkArguments
      );
      return warn;
    }

    it.each([
      {
        title: '#analyticsMode is next and both options are set',
        analytics: {
          analyticsMode: 'next' as const,
          analyticsClientMiddleware: middleware,
          anonymous: false,
        },
        message:
          "[Warning] Event Protocol ignores the analytics.analyticsClientMiddleware and analytics.anonymous options, which only Coveo UA uses. If you use Coveo UA, set analytics.analyticsMode to 'legacy'; otherwise, remove them.",
      },
      {
        title: '#analyticsMode is missing and only #anonymous is set',
        analytics: {anonymous: true},
        message:
          "[Warning] Event Protocol ignores the analytics.anonymous option, which only Coveo UA uses. If you use Coveo UA, set analytics.analyticsMode to 'legacy'; otherwise, remove it.",
      },
      {
        title: '#analyticsMode is missing and only #disableBrowserPrivacySignals is set',
        analytics: {disableBrowserPrivacySignals: true},
        message:
          "[Warning] Event Protocol ignores the analytics.disableBrowserPrivacySignals option, which only Coveo UA uses. If you use Coveo UA, set analytics.analyticsMode to 'legacy'; otherwise, remove it.",
      },
      {
        title: '#analyticsMode is next and only #disableBrowserPrivacySignals is set',
        analytics: {analyticsMode: 'next' as const, disableBrowserPrivacySignals: true},
        message:
          "[Warning] Event Protocol ignores the analytics.disableBrowserPrivacySignals option, which only Coveo UA uses. If you use Coveo UA, set analytics.analyticsMode to 'legacy'; otherwise, remove it.",
      },
      {
        title: '#analyticsMode is missing and all three options are set',
        analytics: {
          analyticsClientMiddleware: middleware,
          anonymous: true,
          disableBrowserPrivacySignals: true,
        },
        message:
          "[Warning] Event Protocol ignores the analytics.analyticsClientMiddleware, analytics.anonymous and analytics.disableBrowserPrivacySignals options, which only Coveo UA uses. If you use Coveo UA, set analytics.analyticsMode to 'legacy'; otherwise, remove them.",
      },
    ])('when $title, warns once and names the options', ({analytics, message}) => {
      const warn = initEngineWithAnalytics(analytics);

      expect(warn).toHaveBeenCalledTimes(1);
      expect(warn).toHaveBeenCalledWith(message);
    });

    it('when #analyticsMode is legacy, does not warn', () => {
      const warn = initEngineWithAnalytics({
        analyticsMode: 'legacy',
        analyticsClientMiddleware: middleware,
        anonymous: true,
        disableBrowserPrivacySignals: true,
      });

      expect(warn).not.toHaveBeenCalled();
    });

    it.each([
      {mode: 'next', analyticsMode: 'next' as const},
      {mode: 'missing', analyticsMode: undefined},
    ])(
      'when #analyticsMode is $mode and no such option is set, does not warn',
      ({analyticsMode}) => {
        const warn = initEngineWithAnalytics({analyticsMode, trackingId: 'my-tracking-id'});

        expect(warn).not.toHaveBeenCalled();
      }
    );

    it('when several engines share an analytics configuration, warns only for the first', () => {
      const analytics = {anonymous: true};
      const firstWarn = initEngineWithAnalytics(analytics);
      const secondWarn = initEngineWithAnalytics(analytics);

      expect(firstWarn).toHaveBeenCalledTimes(1);
      expect(secondWarn).not.toHaveBeenCalled();
    });

    it('when a copy linked to a configuration is used first, warns once for both', () => {
      const analytics = {anonymous: true};
      const copyWarn = initEngineWithAnalytics(
        linkAnalyticsConfigurationCopy({...analytics, enabled: false}, analytics)
      );
      const originalWarn = initEngineWithAnalytics(analytics);

      expect(copyWarn).toHaveBeenCalledTimes(1);
      expect(originalWarn).not.toHaveBeenCalled();
    });
  });
});
