import {fetchInterface} from '../insight-interface/insight-interface-actions.js';
import {insightConfigurationReducer} from './insight-configuration-slice.js';
import {
  getInsightConfigurationInitialState,
  type InsightConfigurationState,
} from './insight-configuration-state.js';

describe('insight configuration slice', () => {
  let state: InsightConfigurationState;

  beforeEach(() => {
    state = getInsightConfigurationInitialState();
  });

  it('should have an initial state', () => {
    expect(insightConfigurationReducer(undefined, {type: 'foo'})).toEqual(
      getInsightConfigurationInitialState()
    );
  });

  it('should set the insight id when fetching the interface of an insight configuration', () => {
    const modifiedState = insightConfigurationReducer(
      state,
      fetchInterface.pending('some-request-id', {insightId: 'foo'})
    );

    expect(modifiedState.insightId).toBe('foo');
  });

  it('should keep the insight id when fetching the interface without an insight id', () => {
    const modifiedState = insightConfigurationReducer(
      {insightId: 'foo'},
      fetchInterface.pending('some-request-id')
    );

    expect(modifiedState.insightId).toBe('foo');
  });
});
