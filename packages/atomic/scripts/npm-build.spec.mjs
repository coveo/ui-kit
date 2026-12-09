import {execFileSync} from 'node:child_process';
import {readdirSync, readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {describe, expect, it} from 'vitest';

const esmDir = fileURLToPath(new URL('../dist/esm', import.meta.url));

describe('the npm ESM build', () => {
  it('should not import any JSON module', () => {
    const filesImportingJson = readdirSync(esmDir, {recursive: true}).filter(
      (file) =>
        file.endsWith('.js') &&
        /\b(?:from|import)\s*["'][^"']+\.json["']/.test(readFileSync(join(esmDir, file), 'utf8'))
    );

    expect(
      filesImportingJson,
      'webpack and Rspack only expose the default export of a JSON module imported from a "type": "module" package, and Node.js needs an import attribute. Set the value at build time instead, with a `define` in rslib.config.mjs.'
    ).toEqual([]);
  });

  it('should not reference a file with new URL(path, import.meta.url)', () => {
    const filesReferencingFiles = readdirSync(esmDir, {recursive: true}).filter(
      (file) =>
        file.endsWith('.js') &&
        /new URL\(\s*(["'`])[^"'`]*\1\s*,\s*import\.meta\.url\s*\)/.test(
          readFileSync(join(esmDir, file), 'utf8')
        )
    );

    expect(
      filesReferencingFiles,
      'webpack, Turbopack and Vite bundle the file that new URL(path, import.meta.url) names, and fail when it is not a file, such as `./`. The npm build drops comments, so a `webpackIgnore` comment does not help: pass `new URL(import.meta.url)` as the base instead.'
    ).toEqual([]);
  });

  it('should export the version of the Headless package it was built with', async () => {
    const {headlessVersion} = await import('../dist/esm/versions.js');
    const {version} = createRequire(import.meta.url)('@coveo/headless/package.json');

    expect(headlessVersion).toBe(version);
  });

  it('should let esbuild bundle only the components that a class imported from @coveo/atomic/components needs', async () => {
    const {build} = await import('esbuild');
    const bundledComponents = async (contents) => {
      const {metafile} = await build({
        stdin: {contents, resolveDir: fileURLToPath(new URL('..', import.meta.url))},
        bundle: true,
        format: 'esm',
        write: false,
        metafile: true,
        logLevel: 'silent',
        plugins: [
          {
            name: 'other-packages-external',
            setup: (pluginBuild) =>
              pluginBuild.onResolve({filter: /^[^./]/}, ({path}) =>
                path.startsWith('@coveo/atomic') ? undefined : {path, external: true}
              ),
          },
        ],
      });
      const [output] = Object.values(metafile.outputs);
      return Object.entries(output.inputs)
        .filter(([, {bytesInOutput}]) => bytesInOutput > 0)
        .map(
          ([file]) => file.match(/dist\/esm\/components\/[a-z]+\/(atomic-[a-z0-9-]+)\/\1\.js$/)?.[1]
        )
        .filter(Boolean)
        .sort();
    };

    const throughBarrel = await bundledComponents(
      "import {AtomicSearchBox} from '@coveo/atomic/components'; console.log(AtomicSearchBox);"
    );

    expect(throughBarrel).toContain('atomic-search-box');
    expect(
      throughBarrel,
      'esbuild keeps every side-effectful module that a bundled barrel re-exports from directly, so the src/components/*/index.ts barrels re-export through the src/barrel/ modules.'
    ).toEqual(await bundledComponents("import '@coveo/atomic/components/atomic-search-box';"));
  });

  describe('asset and lang URLs', () => {
    /**
     * Runs `getAssetPath` of the build in a separate Node.js process, with the build's modules
     * loaded from `buildUrl`, so that their `import.meta.url` is the URL that a browser would
     * give them.
     *
     * @param {string} buildUrl The URL that the `dist/esm` folder is served from.
     * @param {string} pageUrl The URL of the page.
     * @param {string} path The path that a component asks for, such as `./lang`.
     * @param {string} [servedDir] The folder that `buildUrl` serves, `dist/esm` by default.
     */
    const assetPath = (buildUrl, pageUrl, path, servedDir = esmDir) =>
      execFileSync(
        process.execPath,
        [
          '--input-type=module',
          '--eval',
          `
          import {readFileSync} from 'node:fs';
          import {registerHooks} from 'node:module';
          import {fileURLToPath} from 'node:url';
          const [esmUrl, servedUrl, buildUrl, pageUrl, path] = JSON.parse(process.argv[1]);
          registerHooks({
            resolve: (specifier, context, nextResolve) =>
              specifier.startsWith(buildUrl) || context.parentURL?.startsWith(buildUrl)
                ? {url: new URL(specifier, context.parentURL).href, shortCircuit: true}
                : nextResolve(specifier, context),
            load: (url, context, nextLoad) =>
              url.startsWith(buildUrl)
                ? {
                    format: 'module',
                    source: readFileSync(fileURLToPath(new URL(url.slice(buildUrl.length), servedUrl))),
                    shortCircuit: true,
                  }
                : nextLoad(url, context),
          });
          globalThis.window = {document: {baseURI: pageUrl}, location: new URL(pageUrl)};
          const entry = new URL('utils/asset-path-utils.js', esmUrl).href.slice(servedUrl.length);
          const {getAssetPath} = await import(new URL(entry, buildUrl).href);
          process.stdout.write(getAssetPath(path));
          `,
          JSON.stringify([
            `${pathToFileURL(esmDir).href}/`,
            `${pathToFileURL(servedDir).href}/`,
            buildUrl,
            pageUrl,
            path,
          ]),
        ],
        {encoding: 'utf8'}
      );

    it('should load them next to the page when a bundler includes the npm build', () => {
      const buildUrl = `${pathToFileURL(esmDir).href}/`;

      expect(assetPath(buildUrl, 'https://www.example.com/search/', './lang')).toBe('/search/lang');
      expect(assetPath(buildUrl, 'https://www.example.com/search/', './assets')).toBe(
        '/search/assets'
      );
    });

    it('should load them next to the page when a dev server serves the npm build', () => {
      expect(
        assetPath(
          'http://localhost:3000/node_modules/.vite/deps/',
          'http://localhost:3000/search/',
          './lang'
        )
      ).toBe('/search/lang');
      expect(
        assetPath(
          'https://cdn.jsdelivr.net/npm/@coveo/atomic/dist/esm/',
          'https://www.example.com/',
          './assets'
        )
      ).toBe('/assets');
    });

    it('should load them from the Coveo CDN when the modules come from it', () => {
      // The CDN bundles put this code in the version folder, next to `lang` and `assets`.
      const cdnCode = join(esmDir, 'utils');

      expect(
        assetPath(
          'https://static.cloud.coveo.com/atomic/v3/',
          'https://www.example.com/search/',
          './lang',
          cdnCode
        )
      ).toBe('https://static.cloud.coveo.com/atomic/v3/lang');
      expect(
        assetPath(
          'http://localhost:3000/atomic/v3/',
          'http://localhost:3000/search/',
          './assets',
          cdnCode
        )
      ).toBe('/atomic/v3/assets');
    });

    it('should load them next to the page when esbuild bundles the npm build to CommonJS', async () => {
      const {build} = await import('esbuild');
      const {
        outputFiles: [bundle],
      } = await build({
        entryPoints: [join(esmDir, 'utils/asset-path-utils.js')],
        bundle: true,
        format: 'cjs',
        write: false,
        logLevel: 'silent',
      });
      const module = {exports: {}};
      new Function('module', 'exports', 'window', bundle.text)(module, module.exports, {
        document: {baseURI: 'https://www.example.com/search/'},
        location: new URL('https://www.example.com/search/'),
      });

      expect(module.exports.getAssetPath('./lang')).toBe('/search/lang');
    });

    it('should load them next to the page when the Atomic React CDN bundles include the npm build', () => {
      expect(
        assetPath(
          'https://static.cloud.coveo.com/atomic-react/v3/esm/',
          'https://www.example.com/search/',
          './lang'
        )
      ).toBe('/search/lang');
    });
  });
});
