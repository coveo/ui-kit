import {createMockAttachedResult} from '../../test/mock-attached-results.js';
import {buildMockInsightEngine} from '../../test/mock-engine-v2.js';
import {buildMockInsightState} from '../../test/mock-insight-state.js';
import {setAttachedResults} from './attached-results-actions.js';
import {loadAttachedResultsActions} from './attached-results-actions-loader.js';

describe('#loadAttachedResultsActions', () => {
  const results = [createMockAttachedResult()];

  it('does not log a deprecation warning when #setAttachedResults is used without #loading', () => {
    const engine = buildMockInsightEngine(buildMockInsightState());

    loadAttachedResultsActions(engine).setAttachedResults({results});

    expect(engine.logger.warn).not.toHaveBeenCalled();
  });

  it('logs a deprecation warning once per engine when #setAttachedResults is used with #loading', () => {
    const engine = buildMockInsightEngine(buildMockInsightState());
    const actions = loadAttachedResultsActions(engine);

    actions.setAttachedResults({results, loading: false});
    actions.setAttachedResults({results, loading: true});

    expect(engine.logger.warn).toHaveBeenCalledOnce();
    expect(engine.logger.warn).toHaveBeenCalledWith(
      expect.stringContaining('The `loading` property of the `setAttachedResults` payload')
    );
  });

  it('returns the action of the original #setAttachedResults action creator', () => {
    const engine = buildMockInsightEngine(buildMockInsightState());

    const action = loadAttachedResultsActions(engine).setAttachedResults({
      results,
      loading: true,
    });

    expect(action).toEqual(setAttachedResults({results, loading: true}));
  });

  it.each([null, undefined])(
    'returns the validation error of the original #setAttachedResults action creator when the payload is %s',
    (payload) => {
      const engine = buildMockInsightEngine(buildMockInsightState());
      const invalidPayload = payload as unknown as Parameters<typeof setAttachedResults>[0];

      const action = loadAttachedResultsActions(engine).setAttachedResults(invalidPayload);

      const {error: expectedError} = setAttachedResults(invalidPayload) as {
        error?: {message: string};
      };

      expect(expectedError?.message).toBeTruthy();
      expect(action).toMatchObject({
        type: setAttachedResults.type,
        error: {message: expectedError?.message},
      });
      expect(engine.logger.warn).not.toHaveBeenCalled();
    }
  );
});
