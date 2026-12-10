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
    case 'next':
      return getNextAnalyticsConfig(recsConfig, enabled);
    case 'legacy':
      return {
        ...getDefaultAnalyticsConfig(analytics, enabled),
        analyticsMode: 'legacy',
        analyticsClientMiddleware: (event: string, payload: AnalyticsPayload) =>
          augmentAnalytics(event, payload, analytics),
      };
    default:
      return getDefaultAnalyticsConfig(analytics, enabled);
  }
}

function getDefaultAnalyticsConfig(
  analytics: AnalyticsConfiguration | undefined,
  enabled: boolean
): AnalyticsConfiguration {
  return {
    enabled,
    ...augmentAnalyticsConfigWithDocument(),
    ...augmentAnalyticsConfigWithAtomicVersion(),
    ...analytics,
  };
}

function augmentAnalytics(event: string, payload: AnalyticsPayload, analytics: LegacyAnalytics) {
  let result = augmentWithExternalMiddleware(event, payload, analytics);
  result = augmentAnalyticsWithAtomicVersion(result);
  return result;
}
