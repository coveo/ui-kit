import {setCaseAssistConfiguration} from './case-assist-configuration-actions.js';
import {caseAssistConfigurationReducer} from './case-assist-configuration-slice.js';
import {
  type CaseAssistConfigurationState,
  getCaseAssistConfigurationInitialState,
} from './case-assist-configuration-state.js';

describe('case assist slice', () => {
  let state: CaseAssistConfigurationState;

  beforeEach(() => {
    state = getCaseAssistConfigurationInitialState();
  });

  it('should have an initial state', () => {
    expect(caseAssistConfigurationReducer(undefined, {type: 'foo'})).toEqual(
      getCaseAssistConfigurationInitialState()
    );
  });

  it('should allow to set the case assist configuration', () => {
    const testId = 'foo';
    const testLocale = 'bar';
    const modifiedState = caseAssistConfigurationReducer(
      state,
      setCaseAssistConfiguration({caseAssistId: testId, locale: testLocale})
    );
    expect(modifiedState.caseAssistId).toEqual(testId);
    expect(modifiedState.locale).toEqual(testLocale);
  });

  it('keeps the current proxy URL when the proxyBaseUrl option is invalid', () => {
    state.apiBaseUrl = 'https://example.com/case-assist';
    const modifiedState = caseAssistConfigurationReducer(
      state,
      setCaseAssistConfiguration({caseAssistId: 'foo', proxyBaseUrl: 'not-a-url'})
    );

    expect(modifiedState.caseAssistId).toBe('foo');
    expect(modifiedState.apiBaseUrl).toBe('https://example.com/case-assist');
  });
});
