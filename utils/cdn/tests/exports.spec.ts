import {describe, expect, it} from 'vitest';
import {atomicMajor} from './atomic-major.js';

const SEMVER_REGEX = /^\d+\.\d+\.\d+/;
const BUNDLER_INTERNALS_REGEX = /^__(?:webpack|rspack)_/;

function publicExports(mod: Record<string, unknown>) {
  const snapshot = {...mod};
  for (const key of Object.keys(snapshot)) {
    if (BUNDLER_INTERNALS_REGEX.test(key)) {
      delete snapshot[key];
    } else if (key.toLowerCase().includes('version') && typeof snapshot[key] === 'string') {
      expect(snapshot[key]).toMatch(SEMVER_REGEX);
      snapshot[key] = '<version>';
    }
  }
  return snapshot;
}

describe('CDN exports checks', () => {
  it.each(['index', 'index.esm', 'atomic.esm'])('did %s exports changed?', async (file) => {
    const module = await import(`../dist/proda/StaticCDN/atomic/v${atomicMajor}/${file}.js`);
    expect(publicExports(module)).toMatchSnapshot();
  });

  it('does index.esm export everything index exports?', async () => {
    const index = await import(`../dist/proda/StaticCDN/atomic/v${atomicMajor}/index.js`);
    const indexEsm = await import(`../dist/proda/StaticCDN/atomic/v${atomicMajor}/index.esm.js`);
    expect(Object.keys(indexEsm)).toEqual(expect.arrayContaining(Object.keys(index)));
  });
});
