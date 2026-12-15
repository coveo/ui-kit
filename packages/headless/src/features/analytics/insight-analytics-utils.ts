import type {InsightPanel} from '@coveo/relay-event-types';
import type {InsightAppState} from '../../state/insight-app-state.js';
import {
  getCaseContextAnalyticsMetadata,
  reservedCaseContextKeys,
} from '../case-context/case-context-state.js';

/**
 * The maximum length that the event schema accepts for the subject of a case.
 */
const caseSubjectMaxLength = 255;

export const analyticsEventCaseContext = (
  state: Partial<InsightAppState>
): InsightPanel.Context => {
  const metadata = getCaseContextAnalyticsMetadata(state.insightCaseContext);
  const caseSubject = metadata.caseContext[reservedCaseContextKeys.caseSubject];
  return {
    targetId: metadata.caseId || '',
    targetType: 'Case',
    caseNumber: metadata.caseNumber,
    ...(caseSubject && {caseSubject: caseSubject.slice(0, caseSubjectMaxLength)}),
  } as InsightPanel.Context;
};
