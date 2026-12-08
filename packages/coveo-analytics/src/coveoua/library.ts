import * as analytics from '../client/analytics';
import * as donottrack from '../donottrack';
import * as history from '../history';
import * as SimpleAnalytics from './simpleanalytics';
import * as storage from '../storage';
export {CoveoAnalyticsClient, type AnalyticsClientSendEventHook} from '../client/analytics';
export type {PreprocessAnalyticsRequest} from '../client/analyticsRequestClient';
export type {IRuntimeEnvironment} from '../client/runtimeEnvironment';
export {CoveoUA, getCurrentClient, handleOneAnalyticsEvent} from './simpleanalytics';
export {
  CoveoSearchPageClient,
  type SearchPageClientProvider,
  type EventDescription,
  type EventBuilder,
} from '../searchPage/searchPageClient';
export {CaseAssistClient, type CaseAssistClientProvider} from '../caseAssist/caseAssistClient';
export {CoveoInsightClient, type InsightClientProvider} from '../insight/insightClient';

export * from '../searchPage/searchPageEvents';
export * from '../caseAssist/caseAssistActions';
export * from '../insight/insightEvents';
export * from '../events';

export {analytics, donottrack, history, SimpleAnalytics, storage};
