import {afterEach, beforeEach, describe, expect, it} from 'vitest';
import {serveCdnAsIs, stopServingCdnAsIs} from './serve-cdn-as-is.js';
import {startupFiles} from './startup-files.js';

describe('CDN entries', () => {
  beforeEach(async () => {
    await serveCdnAsIs();
  });

  afterEach(async () => {
    await stopServingCdnAsIs();
  });

  it('should all run on the same runtime', async () => {
    const runtimes = await Promise.all(
      ['atomic.esm.js', 'index.js', 'index.esm.js'].map(async (entry) =>
        [...(await startupFiles(entry)).keys()].filter((file) => file.startsWith('runtime'))
      )
    );

    expect(runtimes).toEqual([['runtime.js'], ['runtime.js'], ['runtime.js']]);
  });
});
