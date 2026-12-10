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
    case 'legacy':
      return getLegacyAnalyticsConfig(analytics, enabled);
    default:
      return getNextAnalyticsConfig(searchEngineConfig, enabled);
  }
}

function getLegacyAnalyticsConfig(analytics: LegacyAnalytics, enabled: boolean): LegacyAnalytics {
  return {
    enabled,
    ...augmentAnalyticsConfigWithDocument(),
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
