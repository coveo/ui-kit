import type {
  AnalyticsConfiguration as InsightAnalyticsConfiguration,
  EngineConfiguration as InsightEngineConfiguration,
  LegacyAnalytics,
} from '@coveo/headless/insight';
import {
  type AnalyticsPayload,
  augmentAnalyticsConfigWithDocument,
  augmentAnalyticsWithAtomicVersion,
  augmentWithExternalMiddleware,
  getNextAnalyticsConfig,
} from '../../common/interface/analytics-config';

export function getAnalyticsConfig(
  searchEngineConfig: InsightEngineConfiguration,
  enabled: boolean
): InsightAnalyticsConfiguration {
  const {analytics} = searchEngineConfig;
  switch (analytics?.analyticsMode) {
    case 'next':
      return getNextAnalyticsConfig(searchEngineConfig, enabled);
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
  analytics: InsightAnalyticsConfiguration | undefined,
  enabled: boolean
): InsightAnalyticsConfiguration {
  return {
    enabled,
    ...augmentAnalyticsConfigWithDocument(),
    ...analytics,
  };
}

function augmentAnalytics(event: string, payload: AnalyticsPayload, analytics: LegacyAnalytics) {
  let result = augmentWithExternalMiddleware(event, payload, analytics);
  result = augmentAnalyticsWithAtomicVersion(result);
  return result;
}
