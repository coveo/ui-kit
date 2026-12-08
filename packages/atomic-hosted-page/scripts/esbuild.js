// ⚠️  CDN OUTPUT: This build outputs to "cdn/". If you change this path,
// you MUST also update the corresponding "source" field in ui-kit-cd
// (.deployment.config/{commit,dev,prd}.json) and deploy-local-cdn.mjs.
import {readFileSync, renameSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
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
    plugins: [externalizeDependenciesPlugin],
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
