import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {atomicMajor} from './atomic-major.js';
import {serveCdnAsIs, stopServingCdnAsIs} from './serve-cdn-as-is.js';
import {startupFiles} from './startup-files.js';

const staticHeadlessImport = /\b(?:from|import)\s*["'][^"']*\/headless\//;

const gzippedSize = async (code: string) => {
  const gzipped = new Blob([code]).stream().pipeThrough(new CompressionStream('gzip'));
  return (await new Response(gzipped).arrayBuffer()).byteLength;
};

describe('CDN index.esm.js', () => {
  it('should export the loader of index.js itself', async () => {
    const index = await import(`../dist/proda/StaticCDN/atomic/v${atomicMajor}/index.js`);
    const indexEsm = await import(`../dist/proda/StaticCDN/atomic/v${atomicMajor}/index.esm.js`);

    expect(indexEsm.defineCustomElements).toBe(index.defineCustomElements);
  });

  describe('at startup', () => {
    beforeEach(async () => {
      await serveCdnAsIs();
    });

    afterEach(async () => {
      await stopServingCdnAsIs();
    });

    it('should load the loader chunk of index.js instead of a copy', async () => {
      const files = await startupFiles('index.esm.js');
      const loaderFiles = [...(await startupFiles('index.js')).keys()].filter(
        (file) => file !== 'index.js'
      );

      expect([...files.keys()]).toEqual(expect.arrayContaining(loaderFiles));
    });

    it('should not wait for Headless', async () => {
      const files = await startupFiles('index.esm.js');

      const filesThatImportHeadless = [...files]
        .filter(([, code]) => staticHeadlessImport.test(code))
        .map(([file]) => file);
      expect(filesThatImportHeadless).toEqual([]);
    });

    it('should load at most 16 kB gzipped besides the shared chunk', async () => {
      const files = await startupFiles('index.esm.js');
      const sizes = await Promise.all(
        [...files]
          .filter(([file]) => !file.startsWith('atomic-shared'))
          .map(([, code]) => gzippedSize(code))
      );

      expect(sizes.reduce((total, size) => total + size, 0)).toBeLessThanOrEqual(16_000);
    });

    it('should start downloading Headless as soon as it runs', async () => {
      const frame = document.createElement('iframe');
      frame.srcdoc = `<!doctype html><script type="module">import '/atomic/v${atomicMajor}/index.esm.js';</script>`;
      const loaded = new Promise((resolve) =>
        frame.addEventListener('load', resolve, {once: true})
      );
      document.body.append(frame);
      await loaded;

      const requestedHeadless = () =>
        frame
          .contentWindow!.performance.getEntriesByType('resource')
          .some((entry) => entry.name.includes('/headless/'));
      await vi.waitFor(() => expect(requestedHeadless()).toBe(true), {timeout: 5000});
      frame.remove();
    });
  });
});
