import {describe, expect, it} from 'vitest';
import atomicPackage from '../../../packages/atomic/package.json';

// `deploy-local-cdn.mjs` names the folder after Atomic's version, so a major bump moves it.
const atomicMajor = atomicPackage.version.split('.')[0];

const SEMVER_REGEX = /^\d+\.\d+\.\d+/;

function replaceVersions(mod: Record<string, unknown>) {
  const snapshot = {...mod};
  for (const key of Object.keys(snapshot)) {
    if (key.toLowerCase().includes('version') && typeof snapshot[key] === 'string') {
      expect(snapshot[key]).toMatch(SEMVER_REGEX);
      snapshot[key] = '<version>';
    }
  }
  return snapshot;
}

describe('CDN exports checks', () => {
  it.each(['index', 'index.esm', 'atomic.esm'])('did %s exports changed?', async (file) => {
    const module = await import(`../dist/proda/StaticCDN/atomic/v${atomicMajor}/${file}.js`);
    expect(replaceVersions(module)).toMatchSnapshot();
  });
});
