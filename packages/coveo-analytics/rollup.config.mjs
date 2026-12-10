import typescript from '@rollup/plugin-typescript';
import terser from '@rollup/plugin-terser';
import serve from 'rollup-plugin-serve';
import {nodeResolve} from '@rollup/plugin-node-resolve';
import replace from '@rollup/plugin-replace';
import copy from 'rollup-plugin-copy';
import {existsSync, readdirSync, readFileSync, rmSync, writeFileSync} from 'fs';
import {dirname, join, parse, resolve} from 'path';
import packageJson from './package.json' with {type: 'json'};
import * as url from 'url';

/**
 * @typedef {import('rollup').RollupOptions} RollupOptions
 */

const __dirname = url.fileURLToPath(new URL('.', import.meta.url));

/**
 * `@rollup/plugin-typescript` forwards TypeScript's own source maps to Rollup rather
 * than letting Rollup build them from the original sources, and `tsc` only fills
 * `sourcesContent` when `inlineSources` is enabled. That option therefore has to stay
 * on in `tsconfig.json`, or the published `coveoua*.js.map` files resolve stack frames
 * to `src/*.ts` without carrying any of that source for a debugger to display.
 */
const tsPlugin = () =>
  typescript({
    tsconfig: './tsconfig.json',
  });

const versionReplace = () =>
  replace({
    preventAssignment: true,
    include: 'src/version.ts',
    delimiters: ["'", "'"],
    local: JSON.stringify(packageJson.version), // replaces 'local' in src/version.ts
  });

/**
 * `@rollup/plugin-typescript` emits declarations from the on-disk sources, so the
 * `local` placeholder in `src/version.ts` survives into `version.d.ts` even though
 * `versionReplace` rewrites it in the bundles. Patch the emitted declaration so the
 * published types keep announcing the real version.
 */
const versionReplaceInDeclaration = () => ({
  name: 'version-replace-in-declaration',
  writeBundle() {
    const declaration = resolve(__dirname, './dist/definitions/version.d.ts');
    if (!existsSync(declaration)) {
      return;
    }
    const contents = readFileSync(declaration, 'utf8');
    writeFileSync(
      declaration,
      contents
        .replace("'local'", `'${packageJson.version}'`)
        .replace('"local"', `"${packageJson.version}"`)
    );
  },
});

/**
 * The package is `"type": "module"`, so TypeScript reads `dist/definitions` as ES modules, which
 * need full relative specifiers under `node16`/`nodenext`. `tsc` emits them extensionless, because
 * the sources use them that way, so append `.js` or `/index.js` to every relative specifier. Also
 * delete the `{"type": "commonjs"}` stub that earlier builds wrote there, since `build` doesn't
 * clean `dist` and the stub would make TypeScript read these declarations as CommonJS again.
 */
const declarationImportExtensions = () => ({
  name: 'declaration-import-extensions',
  writeBundle() {
    const definitions = resolve(__dirname, './dist/definitions');
    rmSync(join(definitions, 'package.json'), {force: true});
    const relativeSpecifier = /(\bfrom\s*|\bimport\s*\(\s*)(['"])(\.{1,2}\/[^'"]*)\2/g;
    for (const file of readdirSync(definitions, {recursive: true})) {
      if (!file.endsWith('.d.ts')) {
        continue;
      }
      const path = join(definitions, file);
      const contents = readFileSync(path, 'utf8');
      const rewritten = contents.replace(relativeSpecifier, (match, prefix, quote, specifier) => {
        if (specifier.endsWith('.js')) {
          return match;
        }
        const target = resolve(dirname(path), specifier);
        if (existsSync(`${target}.d.ts`)) {
          return `${prefix}${quote}${specifier}.js${quote}`;
        }
        if (existsSync(join(target, 'index.d.ts'))) {
          return `${prefix}${quote}${specifier}/index.js${quote}`;
        }
        this.error(`Cannot resolve '${specifier}' from ${path}.`);
      });
      if (rewritten !== contents) {
        writeFileSync(path, rewritten);
      }
    }
  },
});

/**
 * @param {{sourceFileName: string, aliasFileName: string}} options
 */
const aliasFile = ({sourceFileName, aliasFileName}) => {
  const {dir: dest, base: rename} = parse(aliasFileName);
  return copy({
    hook: 'writeBundle',
    targets: [{src: sourceFileName, dest, rename}],
  });
};

/**
 * The UMD files keep their `.js` names, which the CDN, the snippet and the Quantic static
 * resources rely on. Under `"type": "module"` a bundler or Node would read them as ES modules
 * and skip their CommonJS branch, so the `exports` map points their paths to `.cjs` copies.
 * @satisfies {RollupOptions}
 */
const coveouaConfig = {
  input: './src/coveoua/browser.ts',
  output: [
    {
      file: './dist/coveoua.js',
      format: 'umd',
      name: 'coveoua',
      sourcemap: true,
      plugins: [
        terser({format: {comments: false}}),
        aliasFile({sourceFileName: './dist/coveoua.js', aliasFileName: './dist/coveoua.cjs'}),
      ],
    },
    {
      file: './dist/coveoua.browser.js',
      format: 'iife',
      name: 'coveoua',
      sourcemap: true,
      plugins: [terser({format: {comments: false}})],
    },
    {
      file: './dist/coveoua.debug.js',
      format: 'umd',
      name: 'coveoua',
      sourcemap: true,
      plugins: [
        aliasFile({
          sourceFileName: './dist/coveoua.debug.js',
          aliasFileName: './dist/coveoua.debug.cjs',
        }),
      ],
    },
  ],
  plugins: [
    nodeResolve({preferBuiltins: true, browser: true}),
    versionReplace(),
    tsPlugin(),
    process.env.SERVE
      ? serve({
          contentBase: ['dist', 'public'],
          port: 9001,
          open: true,
          headers: {
            'Access-Control-Allow-Origin': 'http://localhost:9001',
          },
        })
      : null,
  ],
};

/**
 * @satisfies {RollupOptions}
 */
const nodeModulesConfig = {
  input: './src/coveoua/library.ts',
  output: {
    file: `./dist/library.js`,
    format: 'es',
  },
  plugins: [nodeResolve({preferBuiltins: true}), versionReplace(), tsPlugin()],
};

/**
 * @satisfies {RollupOptions}
 */
const browserModulesConfig = {
  input: './src/coveoua/headless.ts',
  output: {
    file: `./dist/browser.js`,
    format: 'es',
  },
  plugins: [
    nodeResolve({preferBuiltins: true}),
    versionReplace(),
    typescript({
      tsconfig: './tsconfig.json',
      target: 'es6',
    }),
  ],
};

/**
 * TypeScript types `dist/esm/<module>.js` through a sibling `dist/esm/<module>.d.ts`, which
 * `tsc` doesn't emit there: it writes every declaration to `dist/definitions`. Emit a `.d.ts` per
 * module that re-exports those declarations, keeping the published types generated from source
 * rather than hand-maintained.
 *
 * @param {string[]} moduleNames
 */
const declarationShims = (moduleNames) => ({
  name: 'declaration-shims',
  writeBundle() {
    for (const moduleName of moduleNames) {
      const declaration = resolve(__dirname, `./dist/definitions/${moduleName}.d.ts`);
      if (!existsSync(declaration)) {
        this.error(
          `Cannot emit a declaration shim for '${moduleName}': ${declaration} does not exist.`
        );
      }
      const content = readFileSync(declaration, 'utf8');
      const lines = [`export * from '../definitions/${moduleName}.js';`];
      if (/\bexport default\b/.test(content)) {
        lines.push(`export {default} from '../definitions/${moduleName}.js';`);
      }
      writeFileSync(resolve(__dirname, `./dist/esm/${moduleName}.d.ts`), `${lines.join('\n')}\n`);
    }
  },
});

/**
 * The exact set of modules Headless previously vendored under
 * `packages/headless/src/api/analytics/coveo.analytics/`, and nothing more.
 *
 * This list is deliberately scoped rather than "every leaf module": `history` and `storage` are
 * exported as `coveo.analytics/history` and `coveo.analytics/storage`, and `cookieutils` and
 * `detector` are internal modules they import. Other
 * modules (`events`, `searchPage/searchPageEvents`, `donottrack`, `client/utils`, …) are just
 * as cheap to unbundle but nothing imports them at runtime today — Headless references them
 * only through `import type`, which resolves to `dist/definitions/**` and is erased. Add to
 * this list when a real runtime consumer appears, not speculatively.
 *
 * Note that the analytics clients themselves are not viable candidates: `client/analytics`
 * participates in an import cycle with `hook/*` and `plugins/*`, so unbundling any of them
 * emits nearly the whole library and yields no treeshaking benefit.
 */
const unbundledModules = {
  cookieutils: './src/cookieutils.ts',
  detector: './src/detector.ts',
  history: './src/history.ts',
  storage: './src/storage.ts',
};

/**
 * Unbundled, per-module ESM output so a consumer can import a single module instead of a whole
 * bundle. `preserveModules` keeps one output file per source module.
 * @satisfies {RollupOptions}
 */
const unbundledModulesConfig = {
  input: unbundledModules,
  output: {
    dir: './dist/esm',
    format: 'es',
    preserveModules: true,
    preserveModulesRoot: 'src',
    entryFileNames: '[name].js',
    chunkFileNames: '[name].js',
  },
  plugins: [
    nodeResolve({preferBuiltins: true}),
    versionReplace(),
    typescript({
      tsconfig: './tsconfig.json',
      // ES2020 keeps async/await native so no `tslib` helper import is emitted, which would
      // otherwise leak a `node_modules/` path into the per-module output.
      target: 'es2020',
      importHelpers: false,
      declaration: false,
      declarationMap: false,
      declarationDir: undefined,
    }),
    declarationShims(Object.keys(unbundledModules)),
  ],
};

/**
 * @satisfies {RollupOptions}
 */
const reactNativeConfig = {
  external: ['react-native'],
  input: './src/react-native/index.ts',
  output: {
    file: './dist/react-native.js',
    format: 'es',
  },
  plugins: [
    nodeResolve({preferBuiltins: true}),
    versionReplace(),
    typescript({
      tsconfig: './tsconfig.json',
      target: 'es6',
    }),
    versionReplaceInDeclaration(),
    declarationImportExtensions(),
  ],
};

export default [
  coveouaConfig,
  nodeModulesConfig,
  browserModulesConfig,
  unbundledModulesConfig,
  reactNativeConfig,
];
