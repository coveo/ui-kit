import {afterEach, describe, expect, it, vi} from 'vitest';
import {atomicMajor} from './atomic-major.js';

const load = (file: string) => import(`../dist/proda/StaticCDN/atomic/v${atomicMajor}/${file}.js`);

describe('CDN deprecation notices', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  // Runs before `index.js` loads: a module runs once per page, so its notice couldn't show here a second time.
  it.each(['index.esm', 'atomic.esm'])('should load %s.js without a warning', async (file) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    await load(file);

    expect(warn).not.toHaveBeenCalled();
  });

  // v4 publishes no `index.js` address, so it has nothing to warn about.
  it.runIf(atomicMajor === '3')(
    'should point index.js users to index.esm.js, with one warning',
    async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

      await load('index');

      expect(warn.mock.calls).toEqual([
        [expect.stringContaining('Import from `index.esm.js` in the same folder instead')],
      ]);
    }
  );
});
