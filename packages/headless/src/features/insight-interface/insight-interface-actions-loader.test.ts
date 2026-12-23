import {buildMockInsightEngine} from '../../test/mock-engine-v2.js';
import {buildMockInsightState} from '../../test/mock-insight-state.js';
import {fetchInterface} from './insight-interface-actions.js';
import {loadInsightInterfaceActions} from './insight-interface-actions-loader.js';

describe('#loadInsightInterfaceActions', () => {
  it('exposes the original #fetchInterface thunk, with its lifecycle action creators', () => {
    const engine = buildMockInsightEngine(buildMockInsightState());

    expect(loadInsightInterfaceActions(engine).fetch).toBe(fetchInterface);
  });
});
