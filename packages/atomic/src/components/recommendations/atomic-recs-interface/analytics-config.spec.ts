import type {RecommendationEngineConfiguration} from '@coveo/headless/recommendation';
import {describe, expect, it, vi} from 'vitest';
import {getAnalyticsConfig} from './analytics-config';
import {buildTestRecommendationEngineConfiguration} from '@/vitest-utils/testing-helpers/fixtures/headless/sample-engine-configuration';

vi.mock('@coveo/headless/recommendation', {spy: true});

describe('#getAnalyticsConfig', () => {
  it('should return default configuration when analytics is not defined in recommendationEngineConfig', () => {
    const recommendationEngineConfig = {} as RecommendationEngineConfiguration;
    const enabled = true;
    const config = getAnalyticsConfig(recommendationEngineConfig, enabled);

    expect(config).toEqual(
      expect.objectContaining({
        enabled,
        source: {'@coveo/atomic': '0.0.0'},
        documentLocation: expect.any(String),
      })
    );
    expect(config).not.toHaveProperty('trackingId');
    expect(config.analyticsClientMiddleware).toBeUndefined();

    if (config.originLevel3) {
      expect(config.originLevel3).toEqual(expect.any(String));
    }
  });

  it('should merge default configuration with recommendationEngineConfig.analytics', () => {
    const recommendationEngineConfig: RecommendationEngineConfiguration = {
      ...buildTestRecommendationEngineConfiguration(),
      analytics: {
        trackingId: 'test-tracking-id',
      },
    };
    const enabled = false;
    const config = getAnalyticsConfig(recommendationEngineConfig, enabled);

    expect(config).toEqual(
      expect.objectContaining({
        enabled,
        source: {'@coveo/atomic': '0.0.0'},
        trackingId: 'test-tracking-id',
        documentLocation: expect.any(String),
      })
    );
    expect(config.analyticsClientMiddleware).toBeUndefined();

    if (config.originLevel3) {
      expect(config.originLevel3).toEqual(expect.any(String));
    }
  });

  it('should add the Atomic analytics middleware when analyticsMode is "legacy"', () => {
    const recommendationEngineConfig: RecommendationEngineConfiguration = {
      ...buildTestRecommendationEngineConfiguration(),
      analytics: {analyticsMode: 'legacy'},
    };
    const config = getAnalyticsConfig(recommendationEngineConfig, true);

    expect(config.analyticsClientMiddleware).toBeInstanceOf(Function);
  });

  it('should use next analytics config when analyticsMode is "next"', () => {
    const recommendationEngineConfig: RecommendationEngineConfiguration = {
      ...buildTestRecommendationEngineConfiguration(),
      analytics: {
        analyticsMode: 'next',
        trackingId: 'next-tracking-id',
      },
    };
    const enabled = true;
    const config = getAnalyticsConfig(recommendationEngineConfig, enabled);

    expect(config).toEqual(
      expect.objectContaining({
        enabled,
        source: {'@coveo/atomic': '0.0.0'},
        trackingId: 'next-tracking-id',
        documentLocation: expect.any(String),
      })
    );
    expect(config.analyticsClientMiddleware).toBeUndefined();

    if (config.originLevel3) {
      expect(config.originLevel3).toEqual(expect.any(String));
    }
  });
});
