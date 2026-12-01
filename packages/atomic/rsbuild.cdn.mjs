// ⚠️  CDN OUTPUT: This build outputs to "cdn/". If you change this path,
// you MUST also update the corresponding "source" field in ui-kit-cd
// (.deployment.config/{commit,dev,prd}.json) and deploy-local-cdn.mjs.
import {readFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {relative} from 'node:path/posix';
import {fileURLToPath} from 'node:url';
import {rsbuild as rsbuildApi} from '@rslib/core';
import colors from '../../utils/ci/colors.mjs';
import {generateExternalPackageMappings} from './scripts/externalPackageMappings.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const {version} = JSON.parse(readFileSync(join(__dirname, 'package.json'), 'utf8'));
const {version: headlessVersion} = JSON.parse(
  readFileSync(join(__dirname, '../headless/package.json'), 'utf8')
);
const packageMappings = generateExternalPackageMappings(__dirname);
const sourceDir = join(__dirname, 'src');
const litRuntime =
  /node_modules[\\/](?:lit|lit-html|lit-element|@lit[\\/](?:reactive-element|context)|tslib)[\\/]/;

const rsbuild = await rsbuildApi.createRsbuild({
  cwd: __dirname,
  rsbuildConfig: {
    source: {
      entry: {
        // ⚠️  Changing these entry names affects CDN pointer files in ui-kit-cd.
        'atomic.esm': './src/cdn.ts',
        index: './src/loader.ts',
        'index.esm': './src/index.ts',
      },
      tsconfigPath: './tsconfig.lit.json',
      decorators: {version: 'legacy'},
      define: {
        'process.env.VERSION': JSON.stringify(version),
        'process.env.HEADLESS_VERSION': JSON.stringify(headlessVersion),
        'process.env.NODE_ENV': JSON.stringify('production'),
      },
    },
    output: {
      target: 'web',
      // The browsers that rslib's `es2024` syntax maps to (`ESX_TO_BROWSERSLIST.es2024` in @rslib/core@1.0.7,
      // minus its `node` entry), so that the CDN and npm builds share one declared target instead of the CDN
      // following Rsbuild's default browserslist. Re-check this list when upgrading @rslib/core.
      overrideBrowserslist: [
        'chrome >= 112',
        'edge >= 112',
        'firefox >= 116',
        'safari >= 17',
        'ios_saf >= 17',
      ],
      distPath: {root: 'cdn', js: '', css: ''},
      filename: {js: '[name].js'},
      cleanDistPath: true,
      sourceMap: {js: 'source-map'},
      externals: [
        ({request}, callback) => {
          if (!request) return callback();
          const mapping = packageMappings[request];
          if (mapping?.cdn) {
            return callback(null, mapping.cdn);
          }
          callback();
        },
      ],
      copy: [
        {from: 'dist/lang', to: 'lang'},
        {from: 'dist/assets', to: 'assets'},
        {from: 'dist/themes', to: 'themes'},
      ],
    },
    tools: {
      htmlPlugin: false,
      rspack: (config) => {
        config.output ??= {};
        config.output.module = true;
        config.output.library = {type: 'module'};
        config.output.chunkFormat = 'module';
        config.output.chunkLoading = 'import';
        config.output.chunkFilename = '[name]-[contenthash:8].js';
        config.output.assetModuleFilename = '[name][ext]';
        config.output.environment ??= {};
        config.output.environment.module = true;
        config.output.environment.dynamicImport = true;

        config.experiments ??= {};
        config.experiments.outputModule = true;

        config.optimization ??= {};
        config.optimization.sideEffects = true;
        config.optimization.avoidEntryIife = true;

        config.module ??= {};
        config.module.parser ??= {};
        config.module.parser.javascript ??= {};
        config.module.parser.javascript.importMeta = false;

        config.module.rules ??= [];
        // SVG imports → raw string content (override rsbuild's default asset handling)
        function excludeSvgFromRules(rules) {
          for (const rule of rules) {
            if (rule.test instanceof RegExp && rule.test.test('.svg')) {
              rule.exclude = [/\.svg$/].concat(rule.exclude || []);
            }
            if (rule.oneOf) excludeSvgFromRules(rule.oneOf);
          }
        }
        excludeSvgFromRules(config.module.rules);
        config.module.rules.push({
          test: /\.svg$/,
          type: 'asset/source',
        });

        // Standalone .tw.css files → process through PostCSS, export as JS string
        config.module.rules.unshift({
          test: /\.tw\.css$/,
          type: 'javascript/auto',
          use: [
            {
              loader: resolve(__dirname, 'scripts/lit-css-transform-loader.mjs'),
            },
          ],
        });

        // Pre-process inline css`...` in TypeScript files through PostCSS/Tailwind
        config.module.rules.unshift({
          test: /\.ts$/,
          enforce: 'pre',
          use: [
            {
              loader: resolve(__dirname, 'scripts/lit-css-transform-loader.mjs'),
            },
          ],
        });
        config.module.rules.unshift({
          test: (value) => {
            // If the import path matches src/components/<group>/<component>/<component>.ts or .js, mark it as side-effectful to prevent tree-shaking when imported by other modules.
            const relativePath = relative(resolve(__dirname), value);
            return Boolean(relativePath.match(/^src\/components\/\w*\/([\w-]*)\/\1(\.[jt]s)?$/));
          },
          enforce: 'pre',
          sideEffects: true,
        });

        // Exclude .tw.css from rsbuild's default CSS rules
        for (const rule of config.module.rules) {
          if (
            rule.test instanceof RegExp &&
            rule.test.test('.css') &&
            !rule.test.test('.tw.css.ts')
          ) {
            rule.exclude = [/\.tw\.css$/].concat(rule.exclude || []);
          }
        }
      },
    },
    performance: {
      chunkSplit: {
        strategy: 'split-by-module',
        override: {
          cacheGroups: {
            // One chunk for the code most components share, instead of hundreds of tiny ones.
            // Why only Atomic's source and the Lit runtime, and why 10:
            // docs/adr/0001-group-shared-modules-in-one-cdn-chunk.md
            shared: {
              test: (module) => {
                const resource = module.resource ?? '';
                return resource.startsWith(sourceDir) || litRuntime.test(resource);
              },
              minChunks: 10,
              name: 'atomic-shared',
              priority: 0,
              reuseExistingChunk: true,
            },
            // Keep each lazily imported dayjs locale in its own chunk; otherwise
            // split-by-module folds all 140+ of them into the dayjs chunk every page loads.
            dayjsLocales: {
              test: /node_modules[\\/]dayjs[\\/]locale[\\/]/,
              priority: 0,
              name: false,
              reuseExistingChunk: true,
            },
          },
        },
      },
    },
  },
});

await rsbuild.build();
console.log(colors.bold.blue('CDN build complete'));
