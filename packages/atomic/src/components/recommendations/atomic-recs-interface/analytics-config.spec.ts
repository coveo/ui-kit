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

  it.each([{analyticsMode: undefined}, {analyticsMode: 'next' as const}])(
    'should merge recommendationEngineConfig.analytics and set the Atomic version last when analyticsMode is $analyticsMode',
    ({analyticsMode}) => {
      const recommendationEngineConfig: RecommendationEngineConfiguration = {
        ...buildTestRecommendationEngineConfiguration(),
        analytics: {
          analyticsMode,
          trackingId: 'test-tracking-id',
          source: {'@coveo/atomic': '9.9.9'},
        },
      };
      const config = getAnalyticsConfig(recommendationEngineConfig, false);

      expect(config).toEqual(
        expect.objectContaining({
          enabled: false,
          source: {'@coveo/atomic': '0.0.0'},
          trackingId: 'test-tracking-id',
          documentLocation: expect.any(String),
        })
      );
      expect(config.analyticsClientMiddleware).toBeUndefined();
    }
  );

  it('should add an analytics client middleware when analyticsMode is "legacy"', () => {
    const recommendationEngineConfig: RecommendationEngineConfiguration = {
      ...buildTestRecommendationEngineConfiguration(),
      analytics: {
        analyticsMode: 'legacy',
        trackingId: 'legacy-tracking-id',
      },
    };
    const config = getAnalyticsConfig(recommendationEngineConfig, true);

    expect(config).toEqual(
      expect.objectContaining({
        analyticsMode: 'legacy',
        enabled: true,
        source: {'@coveo/atomic': '0.0.0'},
        trackingId: 'legacy-tracking-id',
        documentLocation: expect.any(String),
      })
    );
    expect(config.analyticsClientMiddleware).toBeInstanceOf(Function);
  });
});
