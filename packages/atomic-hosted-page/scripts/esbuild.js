// ⚠️  CDN OUTPUT: This build outputs to "cdn/". If you change this path,
// you MUST also update the corresponding "source" field in ui-kit-cd
// (.deployment.config/{commit,dev,prd}.json) and deploy-local-cdn.mjs.
import {readFileSync, renameSync} from 'node:fs';
import {dirname, relative, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import esbuild from 'esbuild';

const __dirname = dirname(fileURLToPath(import.meta.url));
const cdnDir = resolve(__dirname, '../cdn');
const buenoJson = JSON.parse(readFileSync(resolve(__dirname, '../../bueno/package.json'), 'utf8'));
const headlessJson = JSON.parse(
  readFileSync(resolve(__dirname, '../../headless/package.json'), 'utf8')
);
const isNightly = process.env.IS_NIGHTLY === 'true';
const commitSha = process.env.CDN_COMMIT_SHA;

const headlessVersion = isNightly
  ? `v${headlessJson.version.split('.').shift()}-nightly`
  : `v${headlessJson.version}`;
const buenoVersion = isNightly
  ? `v${buenoJson.version.split('.').shift()}-nightly`
  : `v${buenoJson.version}`;

const headlessBase = commitSha ? `/headless/commits/${commitSha}` : `/headless/${headlessVersion}`;
const buenoBase = commitSha ? `/bueno/commits/${commitSha}` : `/bueno/${buenoVersion}`;

const packageMappings = {
  '@coveo/headless': `${headlessBase}/headless.esm.js`,
  '@coveo/bueno': `${buenoBase}/bueno.esm.js`,
};

const externalizeDependenciesPlugin = {
  name: 'externalize-dependencies',
  setup(build) {
    build.onResolve({filter: /.*/}, (args) => {
      const packageMapping = packageMappings[args.path];

      if (packageMapping) {
        return {
          path: packageMapping,
          external: true,
        };
      }

      return null;
    });
  },
};

/**
 * The `sideEffects` field of package.json lists the npm build in `dist`, but this build bundles
 * `src`, which esbuild would then treat as free of side effects and drop when nothing uses its
 * exports: the autoloader, which `atomic-hosted-page.ts` imports for its side effects only, and
 * the component that registers `atomic-hosted-ui`.
 */
const sourceSideEffects = [/^src\/autoloader\/[^/]+\.ts$/, /^src\/components\/[^/]+\/[^/]+\.ts$/];
const packageDir = resolve(__dirname, '..');

const keepSourceSideEffectsPlugin = {
  name: 'keep-source-side-effects',
  setup(build) {
    build.onResolve({filter: /^\./}, async (args) => {
      if (args.pluginData?.keepSourceSideEffects) {
        return null;
      }
      const result = await build.resolve(args.path, {
        kind: args.kind,
        importer: args.importer,
        resolveDir: args.resolveDir,
        pluginData: {keepSourceSideEffects: true},
      });
      const sourcePath = relative(packageDir, result.path).split(sep).join('/');
      if (
        result.errors.length > 0 ||
        !sourceSideEffects.some((pattern) => pattern.test(sourcePath))
      ) {
        return null;
      }
      return {path: result.path, sideEffects: true};
    });
  },
};

esbuild
  .build({
    format: 'esm',
    target: 'es2022',
    entryPoints: [
      './src/index.ts',
      {in: './src/atomic-hosted-page.ts', out: 'atomic-hosted-page.esm'},
      './src/components/atomic-hosted-ui/atomic-hosted-ui.ts',
    ],
    outdir: './cdn',
    chunkNames: 'chunks/[name].[hash]',
    bundle: true,
    splitting: true,
    // esbuild applies the nearest tsconfig.json to the files it resolves, but not to the ones
    // keepSourceSideEffectsPlugin resolves, which would then lose `experimentalDecorators`.
    tsconfig: resolve(packageDir, 'tsconfig.json'),
    plugins: [externalizeDependenciesPlugin, keepSourceSideEffectsPlugin],
  })
  .then(() => {
    // The CDN URL keeps the v3 name; tsc names the declaration after the source file.
    renameSync(
      resolve(cdnDir, 'atomic-hosted-page.d.ts'),
      resolve(cdnDir, 'atomic-hosted-page.esm.d.ts')
    );
    console.log('Build successful!');
  })
  .catch((err) => {
    console.error('Build failed:', err);
    process.exit(1);
  });
