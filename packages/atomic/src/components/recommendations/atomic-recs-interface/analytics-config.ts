import type {
  AnalyticsConfiguration,
  LegacyAnalytics,
  RecommendationEngineConfiguration,
} from '@coveo/headless/recommendation';
import {
  type AnalyticsPayload,
  augmentAnalyticsConfigWithAtomicVersion,
  augmentAnalyticsConfigWithDocument,
  augmentAnalyticsWithAtomicVersion,
  augmentWithExternalMiddleware,
  getNextAnalyticsConfig,
} from '../../common/interface/analytics-config';

export function getAnalyticsConfig(
  recsConfig: RecommendationEngineConfiguration,
  enabled: boolean
): AnalyticsConfiguration {
  const {analytics} = recsConfig;
  switch (analytics?.analyticsMode) {
    case 'legacy':
      return getLegacyAnalyticsConfig(analytics, enabled);
    default:
      return getNextAnalyticsConfig(recsConfig, enabled);
  }
}

function getLegacyAnalyticsConfig(analytics: LegacyAnalytics, enabled: boolean): LegacyAnalytics {
  return {
    enabled,
    ...augmentAnalyticsConfigWithDocument(),
    ...augmentAnalyticsConfigWithAtomicVersion(),
    ...analytics,
    analyticsClientMiddleware: (event: string, payload: AnalyticsPayload) =>
      augmentAnalytics(event, payload, analytics),
  };
}

function augmentAnalytics(event: string, payload: AnalyticsPayload, analytics: LegacyAnalytics) {
  let result = augmentWithExternalMiddleware(event, payload, analytics);
  result = augmentAnalyticsWithAtomicVersion(result);
  return result;
}
