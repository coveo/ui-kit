import {buildMockInsightState} from '../../test/mock-insight-state.js';
import {analyticsEventCaseContext} from './insight-analytics-utils.js';

describe('#analyticsEventCaseContext', () => {
  const buildState = (caseContext: Record<string, string>) =>
    buildMockInsightState({
      insightCaseContext: {caseId: 'some-id', caseNumber: '1234', caseContext},
    });

  it('returns the case id, number and subject', () => {
    expect(analyticsEventCaseContext(buildState({Case_Subject: 'some subject'}))).toEqual({
      targetId: 'some-id',
      targetType: 'Case',
      caseNumber: '1234',
      caseSubject: 'some subject',
    });
  });

  it.each([{}, {Case_Subject: ''}])('omits the subject when the case context is %j', (context) => {
    expect(analyticsEventCaseContext(buildState(context))).not.toHaveProperty('caseSubject');
  });

  it('cuts the subject at the 255 characters that the event schema accepts', () => {
    expect(analyticsEventCaseContext(buildState({Case_Subject: 'a'.repeat(300)}))).toHaveProperty(
      'caseSubject',
      'a'.repeat(255)
    );
  });

  it('returns an empty case id when the case context is not in the state', () => {
    expect(analyticsEventCaseContext({})).toEqual({targetId: '', targetType: 'Case'});
  });
});
