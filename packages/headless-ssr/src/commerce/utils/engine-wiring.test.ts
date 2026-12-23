import {beforeEach, describe, expect, it, vi} from 'vitest';
import {buildLogger} from '@coveo/headless-src/app/logger.js';
import {buildMockCommerceContext} from '@coveo/headless-src/test/mock-context.js';
import {buildMockNavigatorContext} from '@coveo/headless-src/test/mock-navigator-context.js';
import {augmentPreprocessRequestWithForwardedFor} from '../../common/augment-preprocess-request.js';
import type {CommonBuildConfig} from '../types/build.js';
import {augmentCommerceEngineOptions} from './engine-wiring.js';
import {buildSampleCommerceEngineConfiguration} from '@coveo/headless-src/app/commerce-engine/commerce-engine-configuration.js';
import {testSampleCredentials} from '@coveo/headless-src/test/sample-credentials.js';

vi.mock('../../common/augment-preprocess-request.js');
vi.mock('@coveo/headless-src/app/logger.js');

// Type for testing missing navigatorContext
type BuildConfigWithout = Omit<CommonBuildConfig, 'navigatorContext'>;

describe('#augmentCommerceEngineOptions', () => {
  const sampleCommerceConfig = {
    configuration: buildSampleCommerceEngineConfiguration(testSampleCredentials),
  };

  const mockLogger = {
    error: vi.fn(),
    level: 'info' as const,
  };

  const createNavigatorContext = (options = {}) =>
    buildMockNavigatorContext({
      clientId: 'test-client-id',
      ...options,
    });

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(buildLogger).mockReturnValue(mockLogger as unknown as ReturnType<typeof buildLogger>);
  });

  describe('when navigatorContext is provided', () => {
    it('should set the navigatorContext in the engine options', () => {
      const navigatorContext = createNavigatorContext({
        userAgent: 'Mozilla/5.0',
        location: 'https://example.com',
        referrer: 'https://google.com',
      });

      const engineOptions = augmentCommerceEngineOptions(sampleCommerceConfig, {
        navigatorContext,
        context: buildMockCommerceContext(),
      });

      expect(engineOptions.navigatorContextProvider?.()).not.toBeUndefined();
      expect(engineOptions.navigatorContextProvider?.()).toBe(navigatorContext);
      expect(mockLogger.error).not.toHaveBeenCalled();
    });

    it('should call #augmentPreprocessRequestWithForwardedFor with the correct arguments', () => {
      const mockedPreprocessRequest = vi.fn();
      const mockedAugmentPreprocessRequestWithForwardedFor = vi.mocked(
        augmentPreprocessRequestWithForwardedFor
      );
      const navigatorContext = createNavigatorContext({
        forwardedFor: '192.168.1.1',
      });

      augmentCommerceEngineOptions(
        {
          configuration: {
            ...sampleCommerceConfig.configuration,
            preprocessRequest: mockedPreprocessRequest,
          },
        },
        {
          navigatorContext,
          context: buildMockCommerceContext(),
        }
      );

      expect(mockedAugmentPreprocessRequestWithForwardedFor).toHaveBeenCalledWith(
        expect.objectContaining({
          navigatorContext: {
            clientId: 'test-client-id',
            forwardedFor: '192.168.1.1',
            referrer: 'some-test-referrer',
            location: '',
            userAgent: '',
          },
          preprocessRequest: mockedPreprocessRequest,
        })
      );
    });
  });

  describe('when navigatorContext is not provided', () => {
    it('should log an error and set navigatorContext to undefined', () => {
      const buildConfigWithout: BuildConfigWithout = {
        context: buildMockCommerceContext(),
      };

      const engineOptions = augmentCommerceEngineOptions(
        sampleCommerceConfig,
        buildConfigWithout as CommonBuildConfig
      );

      expect(engineOptions.navigatorContextProvider?.()).toBeUndefined();
      expect(mockLogger.error).toHaveBeenCalledWith(
        'No navigatorContext was provided, so this request sends no analytics, on the server or in the browser after hydration. Refer to the Coveo documentation on server-side navigation context for implementation guidance.'
      );
    });

    it('should still call augmentPreprocessRequestWithForwardedFor', () => {
      const mockedAugmentPreprocessRequestWithForwardedFor = vi.mocked(
        augmentPreprocessRequestWithForwardedFor
      );
      const buildConfigWithout: BuildConfigWithout = {
        context: buildMockCommerceContext(),
      };

      augmentCommerceEngineOptions(sampleCommerceConfig, buildConfigWithout as CommonBuildConfig);

      expect(mockedAugmentPreprocessRequestWithForwardedFor).toHaveBeenCalledWith(
        expect.objectContaining({
          navigatorContext: undefined,
        })
      );
    });
  });

  describe('analytics', () => {
    it('should leave the analytics configuration as defined for a visitor with a client ID', () => {
      const engineOptions = augmentCommerceEngineOptions(sampleCommerceConfig, {
        navigatorContext: createNavigatorContext(),
        context: buildMockCommerceContext(),
      });

      expect(engineOptions.configuration.analytics).toBe(
        sampleCommerceConfig.configuration.analytics
      );
    });

    it('should turn analytics off for a visitor without a client ID', () => {
      const engineOptions = augmentCommerceEngineOptions(sampleCommerceConfig, {
        navigatorContext: createNavigatorContext({clientId: ''}),
        context: buildMockCommerceContext(),
      });

      expect(engineOptions.configuration.analytics).toEqual({
        ...sampleCommerceConfig.configuration.analytics,
        enabled: false,
      });
    });

    it('should turn analytics off when capture is off, even with a client ID', () => {
      const engineOptions = augmentCommerceEngineOptions(sampleCommerceConfig, {
        navigatorContext: createNavigatorContext({capture: false}),
        context: buildMockCommerceContext(),
      });

      expect(engineOptions.configuration.analytics?.enabled).toBe(false);
    });

    it('should turn capture off for a visitor without a client ID, even when the navigator context captures', () => {
      const navigatorContext = createNavigatorContext({clientId: '', capture: true});

      const engineOptions = augmentCommerceEngineOptions(sampleCommerceConfig, {
        navigatorContext,
        context: buildMockCommerceContext(),
      });

      expect(engineOptions.navigatorContextProvider?.()).toEqual({
        ...navigatorContext,
        capture: false,
      });
    });

    it('should turn analytics off when no navigator context is provided', () => {
      const buildConfigWithout: BuildConfigWithout = {
        context: buildMockCommerceContext(),
      };

      const engineOptions = augmentCommerceEngineOptions(
        sampleCommerceConfig,
        buildConfigWithout as CommonBuildConfig
      );

      expect(engineOptions.configuration.analytics?.enabled).toBe(false);
    });

    it('should not change the shared definition configuration', () => {
      augmentCommerceEngineOptions(sampleCommerceConfig, {
        navigatorContext: createNavigatorContext({clientId: ''}),
        context: buildMockCommerceContext(),
      });

      expect(sampleCommerceConfig.configuration.analytics?.enabled).not.toBe(false);
    });
  });

  describe('context and cart configuration', () => {
    it('should set the context fields from buildConfig', () => {
      const navigatorContext = createNavigatorContext();

      const engineOptions = augmentCommerceEngineOptions(sampleCommerceConfig, {
        navigatorContext,
        context: {
          ...buildMockCommerceContext(),
          location: {latitude: 37.7749, longitude: -122.4194},
        },
      });

      expect(engineOptions.configuration.context).toEqual({
        view: {url: 'https://example.com'},
        language: 'some-language',
        country: 'some-country',
        location: {latitude: 37.7749, longitude: -122.4194},
        currency: 'some-currency',
      });
    });

    it('should set the cart field from buildConfig', () => {
      const navigatorContext = createNavigatorContext();

      const engineOptions = augmentCommerceEngineOptions(sampleCommerceConfig, {
        navigatorContext,
        context: buildMockCommerceContext(),
        cart: {
          items: [{name: 'foo', price: 10, productId: 'foo_id', quantity: 1}],
        },
      });

      expect(engineOptions.configuration.cart).toEqual({
        items: [
          {
            name: 'foo',
            price: 10,
            productId: 'foo_id',
            quantity: 1,
          },
        ],
      });
    });

    it('should ignore a cart in the definition configuration, since the definition is shared by every request', () => {
      const engineOptions = augmentCommerceEngineOptions(
        {
          configuration: {
            ...sampleCommerceConfig.configuration,
            // @ts-expect-error: the definition configuration does not accept a cart
            cart: {items: [{name: 'bar', price: 5, productId: 'bar_id', quantity: 2}]},
          },
        },
        {
          navigatorContext: createNavigatorContext(),
          context: buildMockCommerceContext(),
        }
      );

      expect(engineOptions.configuration.cart).toBeUndefined();
    });
  });

  describe('access token configuration', () => {
    it('should override the access token when provided in buildConfig', () => {
      const navigatorContext = createNavigatorContext();
      const definitionTokenBefore = sampleCommerceConfig.configuration.accessToken;

      const engineOptions = augmentCommerceEngineOptions(sampleCommerceConfig, {
        navigatorContext,
        context: buildMockCommerceContext(),
        accessToken: 'per-request-token',
      });

      expect(engineOptions.configuration.accessToken).toBe('per-request-token');
      // The override must be request-scoped: the shared definition must NOT be mutated, otherwise
      // one request's token would leak into every later request (and the fallback test below would
      // pass spuriously by reading the mutated value).
      expect(sampleCommerceConfig.configuration.accessToken).toBe(definitionTokenBefore);
      expect(engineOptions.configuration).not.toBe(sampleCommerceConfig.configuration);
    });

    it('should keep the definition access token when none is provided in buildConfig', () => {
      const navigatorContext = createNavigatorContext();

      const engineOptions = augmentCommerceEngineOptions(sampleCommerceConfig, {
        navigatorContext,
        context: buildMockCommerceContext(),
      });

      expect(engineOptions.configuration.accessToken).toBe(
        sampleCommerceConfig.configuration.accessToken
      );
    });
  });
});
