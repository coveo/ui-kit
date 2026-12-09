// ⚠️  CDN OUTPUT: This build outputs to "dist/". If you change this path,
// you MUST also update the corresponding "source" field in ui-kit-cd
// (.deployment.config/{commit,dev,prd}.json) and deploy-local-cdn.mjs.
import {readFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import commonjs from '@rollup/plugin-commonjs';
import json from '@rollup/plugin-json';
import {nodeResolve} from '@rollup/plugin-node-resolve';
import typescript from '@rollup/plugin-typescript';
import {defineConfig} from 'rollup';
import nodePolyfills from 'rollup-plugin-polyfill-node';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const isCDN = process.env.DEPLOYMENT_ENVIRONMENT === 'CDN';
const isNightly = process.env.IS_NIGHTLY === 'true';
const commitSha = process.env.CDN_COMMIT_SHA;

let headlessVersion;
let atomicVersion;

if (isCDN) {
  console.log('Building for CDN');

  const headlessPackageJsonPath = join(__dirname, '../../packages/headless/package.json');
  const atomicPackageJsonPath = join(__dirname, '../../packages/atomic/package.json');

  try {
    const headlessPackageJson = JSON.parse(readFileSync(headlessPackageJsonPath, 'utf8'));
    headlessVersion = isNightly
      ? `v${headlessPackageJson.version.split('.').shift()}-nightly`
      : `v${headlessPackageJson.version}`;
    console.log('Using headless version from package.json:', headlessVersion);

    const atomicPackageJson = JSON.parse(readFileSync(atomicPackageJsonPath, 'utf8'));
    atomicVersion = isNightly
      ? `v${atomicPackageJson.version.split('.').shift()}-nightly`
      : `v${atomicPackageJson.version}`;
    console.log('Using atomic version from package.json:', atomicVersion);
  } catch (error) {
    console.error('Error reading headless package.json:', error);
    throw new Error('Error reading headless package.json');
  }
}

const headlessBase = commitSha ? `/headless/commits/${commitSha}` : `/headless/${headlessVersion}`;
const atomicBase = commitSha ? `/atomic/commits/${commitSha}` : `/atomic/${atomicVersion}`;

const packageMappings = {
  '@coveo/headless/commerce': {
    cdn: `${headlessBase}/commerce/headless.esm.js`,
  },
  '@coveo/headless/insight': {
    cdn: `${headlessBase}/insight/headless.esm.js`,
  },
  '@coveo/headless/recommendation': {
    cdn: `${headlessBase}/recommendation/headless.esm.js`,
  },
  '@coveo/headless/case-assist': {
    cdn: `${headlessBase}/case-assist/headless.esm.js`,
  },
  '@coveo/headless': {
    cdn: `${headlessBase}/headless.esm.js`,
  },
  '@coveo/atomic/loader': {
    cdn: `${atomicBase}/loader/index.js`,
  },
};

const externalizeDependenciesPlugin = () => {
  return {
    name: 'externalize-dependencies',
    resolveId: (source, _importer, _options) => {
      const packageMapping = packageMappings[source];

      if (packageMapping) {
        console.log(`Package cdn import : ${packageMapping.cdn}`);

        return {
          id: packageMapping.cdn,
          external: 'absolute',
        };
      }

      return null;
    },
  };
};

/** @type {import('rollup').ExternalOption} */
const esmExternal = [
  'react',
  'react-dom',
  'react-dom/client',
  'lit',
  /^lit\/.*/,
  /^@lit\/.*/,
  '@coveo/atomic',
  '@coveo/atomic/loader',
  '@coveo/atomic/components',
  /^@coveo\/atomic\/components\/.*/,
  '@coveo/headless',
  /@coveo\/headless\/.*/,
];

/** @type {import('rollup').ExternalOption} */
const cdnExternal = [
  'react',
  'react-dom',
  'react-dom/client',
  /.*\/headless\/(v|commits\/).*/,
  /.*\/atomic\/(v|commits\/).*/,
  /.*\/bueno\/(v|commits\/).*/,
];

const entries = {
  'atomic-react': 'src/index.ts',
  'recommendation/atomic-react': 'src/recommendation.index.ts',
  'commerce/atomic-react': 'src/commerce.index.ts',
};

/**@type {import('rollup').InputPluginOption} */
const plugins = [
  nodePolyfills(),
  typescript(),
  nodeResolve(),
  isCDN && externalizeDependenciesPlugin(),
  commonjs(),
  json(),
];

/**
 * The CDN files bundle each entry into one file and keep `.mjs`, since their URLs are public. The npm
 * build keeps one file per module, which `"type": "module"` makes ES modules, so that bundlers drop
 * the modules of the components that an app doesn't render. It treats the package's own modules as
 * free of side effects, as `"sideEffects": false` declares: otherwise, Rollup copies into each module
 * the Atomic imports of the components that it reaches through a barrel without using them.
 */
export default defineConfig(
  isCDN
    ? Object.entries(entries).map(([name, input]) => ({
        input,
        output: {
          file: `dist/esm/${name}.mjs`,
          format: 'esm',
          sourcemap: true,
          inlineDynamicImports: true,
        },
        external: cdnExternal,
        plugins,
      }))
    : {
        input: entries,
        output: {
          dir: 'dist/esm',
          format: 'esm',
          sourcemap: true,
          preserveModules: true,
          preserveModulesRoot: 'src',
        },
        external: esmExternal,
        treeshake: {moduleSideEffects: (_id, external) => external},
        plugins,
      }
);
