import type {
  AnalyticsClientSendEventHook,
  AnalyticsConfiguration,
  EngineConfiguration,
  LegacyAnalytics,
  SharedAnalytics,
} from '@coveo/headless';
import {getAtomicVersion} from '../../../global/environment';

export type AnalyticsPayload = Parameters<AnalyticsClientSendEventHook>[1];

export function augmentWithExternalMiddleware(
  event: string,
  payload: AnalyticsPayload,
  analytics: LegacyAnalytics
) {
  if (analytics.analyticsClientMiddleware) {
    return analytics.analyticsClientMiddleware(event, payload);
  }
  return payload;
}

export function augmentAnalyticsWithAtomicVersion(payload: AnalyticsPayload) {
  if (payload.customData) {
    payload.customData.coveoAtomicVersion = getAtomicVersion();
  }
  return payload;
}

export function augmentAnalyticsConfigWithDocument(): Pick<
  SharedAnalytics,
  'documentLocation' | 'originLevel3'
> {
  return {
    documentLocation: document.location.href,
    ...(document.referrer && {originLevel3: document.referrer}),
  };
}

const versionMatcher = /^(\d+\.\d+\.\d+)/;

export function augmentAnalyticsConfigWithAtomicVersion(): Required<
  Pick<AnalyticsConfiguration, 'source'>
> {
  return {
    source: {
      '@coveo/atomic': versionMatcher.exec(getAtomicVersion())?.[0] || '0.0.0',
    },
  };
}

export function getNextAnalyticsConfig(
  searchEngineConfig: EngineConfiguration,
  enabled: boolean
): AnalyticsConfiguration {
  const configuration: AnalyticsConfiguration = {
    enabled,
    documentLocation: document.location.href,
    ...(document.referrer && {originLevel3: document.referrer}),
  };

  const analyticsConfiguration = searchEngineConfig.analytics ?? {};
  Object.assign(analyticsConfiguration, augmentAnalyticsConfigWithAtomicVersion());
  Object.assign(configuration, analyticsConfiguration);

  return configuration;
}
