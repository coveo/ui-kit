import type {
  AnalyticsConfiguration,
  LegacyAnalytics,
  SearchEngineConfiguration,
} from '@coveo/headless';
import {
  type AnalyticsPayload,
  augmentAnalyticsConfigWithAtomicVersion,
  augmentAnalyticsConfigWithDocument,
  augmentAnalyticsWithAtomicVersion,
  augmentWithExternalMiddleware,
  getNextAnalyticsConfig,
} from '../../common/interface/analytics-config';
import type {createSearchStore} from './store';

export function getAnalyticsConfig(
  searchEngineConfig: SearchEngineConfiguration,
  enabled: boolean,
  store: ReturnType<typeof createSearchStore>
): AnalyticsConfiguration {
  const {analytics} = searchEngineConfig;
  switch (analytics?.analyticsMode) {
    case 'legacy':
      return getLegacyAnalyticsConfig(analytics, enabled, store);
    default:
      return getNextAnalyticsConfig(searchEngineConfig, enabled);
  }
}

function getLegacyAnalyticsConfig(
  analytics: LegacyAnalytics,
  enabled: boolean,
  store: ReturnType<typeof createSearchStore>
): LegacyAnalytics {
  return {
    enabled,
    ...augmentAnalyticsConfigWithDocument(),
    ...analytics,
    ...augmentAnalyticsConfigWithAtomicVersion(),
    analyticsClientMiddleware: (event: string, payload: AnalyticsPayload) =>
      augmentAnalytics(event, payload, store, analytics),
  };
}

function augmentAnalytics(
  event: string,
  payload: AnalyticsPayload,
  store: ReturnType<typeof createSearchStore>,
  analytics: LegacyAnalytics
) {
  let result = augmentWithExternalMiddleware(event, payload, analytics);
  result = augmentAnalyticsWithAtomicVersion(result);
  result = augmentAnalyticsWithFacetTitles(result, store);
  return result;
}

function augmentAnalyticsWithFacetTitles(
  payload: AnalyticsPayload,
  store: ReturnType<typeof createSearchStore>
) {
  const allFacets = store.getAllFacets();
  const getAtomicFacetLabelOrOriginalTitle = (facetId: string, originalTitle: string) =>
    allFacets[facetId] ? allFacets[facetId].label() : originalTitle;

  if (payload.facetState) {
    payload.facetState = payload.facetState.map(
      (analyticsFacetState: {id: string; title: string}) => {
        const {id, title: originalTitle} = analyticsFacetState;
        return {
          ...analyticsFacetState,
          title: getAtomicFacetLabelOrOriginalTitle(id, originalTitle),
        };
      }
    );
  }

  if (
    payload.customData?.facetTitle &&
    payload.customData.facetId &&
    payload.customData.facetTitle
  ) {
    payload.customData.facetTitle = getAtomicFacetLabelOrOriginalTitle(
      payload.customData.facetId,
      payload.customData.facetTitle
    );
  }
  return payload;
}
