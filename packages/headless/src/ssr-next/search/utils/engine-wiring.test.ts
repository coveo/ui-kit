import {beforeEach, describe, expect, it, vi} from 'vitest';
import {linkAnalyticsConfigurationCopy} from '../../../app/engine.js';
import {buildLogger} from '../../../app/logger.js';

import {buildMockNavigatorContext} from '../../../test/mock-navigator-context.js';
import {augmentPreprocessRequestWithForwardedFor} from '../../common/augment-preprocess-request.js';
import type {BuildConfig} from '../types/build.js';
import {augmentSearchEngineOptions} from './engine-wiring.js';

import {buildSampleSearchEngineConfiguration} from '../../../app/search-engine/search-engine-configuration.js';
import {testSampleCredentials} from '../../../test/sample-credentials.js';
vi.mock('../../common/augment-preprocess-request.js');
vi.mock('../../../app/logger.js');
vi.mock('../../../app/engine.js', {spy: true});

// Type for testing missing navigatorContext
type BuildConfigWithout = Omit<BuildConfig, 'navigatorContext'>;

describe('#augmentSearchEngineOptions', () => {
  const sampleSearchConfig = {
    configuration: buildSampleSearchEngineConfiguration(testSampleCredentials),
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

      const engineOptions = augmentSearchEngineOptions(sampleSearchConfig, {
        navigatorContext,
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

      augmentSearchEngineOptions(
        {
          configuration: {
            ...sampleSearchConfig.configuration,
            preprocessRequest: mockedPreprocessRequest,
          },
        },
        {
          navigatorContext,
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

  describe('analytics', () => {
    it('should leave the analytics configuration as defined for a visitor with a client ID', () => {
      const engineOptions = augmentSearchEngineOptions(sampleSearchConfig, {
        navigatorContext: createNavigatorContext(),
      });

      expect(engineOptions.configuration.analytics).toBe(
        sampleSearchConfig.configuration.analytics
      );
    });

    it('should turn analytics off for a visitor without a client ID', () => {
      const engineOptions = augmentSearchEngineOptions(sampleSearchConfig, {
        navigatorContext: createNavigatorContext({clientId: ''}),
      });

      expect(engineOptions.configuration.analytics).toEqual({
        ...sampleSearchConfig.configuration.analytics,
        enabled: false,
      });
      expect(linkAnalyticsConfigurationCopy).toHaveBeenCalledWith(
        engineOptions.configuration.analytics,
        sampleSearchConfig.configuration.analytics
      );
    });

    it('should turn analytics off when capture is off, even with a client ID', () => {
      const engineOptions = augmentSearchEngineOptions(sampleSearchConfig, {
        navigatorContext: createNavigatorContext({capture: false}),
      });

      expect(engineOptions.configuration.analytics?.enabled).toBe(false);
    });

    it('should turn capture off for a visitor without a client ID, even when the navigator context captures', () => {
      const navigatorContext = createNavigatorContext({clientId: '', capture: true});

      const engineOptions = augmentSearchEngineOptions(sampleSearchConfig, {navigatorContext});

      expect(engineOptions.navigatorContextProvider?.()).toEqual({
        ...navigatorContext,
        capture: false,
      });
    });

    it('should turn analytics off when no navigator context is provided', () => {
      const buildConfigWithout: BuildConfigWithout = {};

      const engineOptions = augmentSearchEngineOptions(
        sampleSearchConfig,
        buildConfigWithout as BuildConfig
      );

      expect(engineOptions.configuration.analytics?.enabled).toBe(false);
    });

    it('should not change the shared definition configuration', () => {
      augmentSearchEngineOptions(sampleSearchConfig, {
        navigatorContext: createNavigatorContext({clientId: ''}),
      });

      expect(sampleSearchConfig.configuration.analytics?.enabled).not.toBe(false);
    });
  });

  describe('when an access token is provided', () => {
    it('should override the definition access token for that request', () => {
      const engineOptions = augmentSearchEngineOptions(sampleSearchConfig, {
        navigatorContext: createNavigatorContext(),
        accessToken: 'per-request-token',
      });

      expect(engineOptions.configuration.accessToken).toBe('per-request-token');
    });

    it('should not mutate the shared definition configuration', () => {
      const definitionToken = sampleSearchConfig.configuration.accessToken;

      augmentSearchEngineOptions(sampleSearchConfig, {
        navigatorContext: createNavigatorContext(),
        accessToken: 'per-request-token',
      });

      expect(sampleSearchConfig.configuration.accessToken).toBe(definitionToken);
    });
  });

  describe('when no access token is provided', () => {
    it('should keep the definition access token', () => {
      const engineOptions = augmentSearchEngineOptions(sampleSearchConfig, {
        navigatorContext: createNavigatorContext(),
      });

      expect(engineOptions.configuration.accessToken).toBe(
        sampleSearchConfig.configuration.accessToken
      );
    });
  });

  describe('when navigatorContext is not provided', () => {
    it('should log an error and set navigatorContext to undefined', () => {
      const buildConfigWithout: BuildConfigWithout = {};

      const engineOptions = augmentSearchEngineOptions(
        sampleSearchConfig,
        buildConfigWithout as BuildConfig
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
      const buildConfigWithout: BuildConfigWithout = {};

      augmentSearchEngineOptions(sampleSearchConfig, buildConfigWithout as BuildConfig);

      expect(mockedAugmentPreprocessRequestWithForwardedFor).toHaveBeenCalledWith(
        expect.objectContaining({
          navigatorContext: undefined,
        })
      );
    });
  });
});
