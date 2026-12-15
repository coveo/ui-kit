import {buildMockCaseAssistEngine} from '../../test/mock-engine-v2.js';
import {buildMockCaseAssistState} from '../../test/mock-case-assist-state.js';
import {loadCaseAssistAnalyticsActions} from './case-assist-analytics-actions-loader.js';

describe('#loadCaseAssistAnalyticsActions', () => {
  it.each([true, false])(
    'does not log a deprecation warning when #logDocumentSuggestionRating is used with %s',
    (liked) => {
      const engine = buildMockCaseAssistEngine(buildMockCaseAssistState());

      loadCaseAssistAnalyticsActions(engine).logDocumentSuggestionRating('id', liked);

      expect(engine.logger.warn).not.toHaveBeenCalled();
    }
  );

  it('logs a deprecation warning once per engine when #logDocumentSuggestionRating is used with a number', () => {
    const engine = buildMockCaseAssistEngine(buildMockCaseAssistState());
    const actions = loadCaseAssistAnalyticsActions(engine);

    actions.logDocumentSuggestionRating('id', 0);
    actions.logDocumentSuggestionRating('id', 1);

    expect(engine.logger.warn).toHaveBeenCalledOnce();
    expect(engine.logger.warn).toHaveBeenCalledWith(
      expect.stringContaining('The numeric `rating` argument of `logDocumentSuggestionRating`')
    );
  });
});
