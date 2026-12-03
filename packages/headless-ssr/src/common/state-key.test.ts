import {stateKey} from '@coveo/headless-src/app/state-key.js';

describe('the key of the Headless engine state', () => {
  it('is a registered symbol, so that every copy of Headless in an app reads the same engine state', () => {
    expect(Symbol.keyFor(stateKey)).toBe('coveo-headless-internal-state');
  });
});
