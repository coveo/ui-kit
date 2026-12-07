// ⚠️  CDN OUTPUT: This build outputs to "cdn/". If you change this path,
// you MUST also update the corresponding "source" field in ui-kit-cd
// (.deployment.config/{commit,dev,prd}.json) and utils/cdn/cdn-packages.mjs.
import {readFileSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import {cdnTargets, npmTarget} from '../../scripts/build-targets.mjs';
import {build} from '../../scripts/esbuild/build.mjs';
import {apacheLicense} from '../../scripts/license/apache.mjs';

const __dirname = dirname(new URL(import.meta.url).pathname).slice(
  process.platform === 'win32' ? 1 : 0
);

const isDevMode = process.argv[2] === 'dev';
const isCDN = process.env.DEPLOYMENT_ENVIRONMENT === 'CDN';
const isNightly = process.env.IS_NIGHTLY === 'true';
const commitSha = process.env.CDN_COMMIT_SHA;

const buenoJsonPath = resolve(__dirname, '../bueno/package.json');
const buenoJson = JSON.parse(readFileSync(buenoJsonPath, 'utf-8'));

const buenoVersion = isNightly
  ? `v${buenoJson.version.split('.').shift()}-nightly`
  : `v${buenoJson.version}`;
const buenoBase = commitSha ? `/bueno/commits/${commitSha}` : `/bueno/${buenoVersion}`;
const buenoPath = isCDN ? `${buenoBase}/bueno.esm.js` : '@coveo/bueno';

/**
 * @type {import('esbuild').BuildOptions}
 */

const entries = [
  {
    entryPoint: 'src/headless/index.ts',
    outfile: 'headless.esm.js',
  },
  {
    entryPoint: 'src/headless/commerce.ts',
    outfile: 'headless/commerce.esm.js',
  },
  {
    entryPoint: 'src/headless/search.ts',
    outfile: 'headless/search.esm.js',
  },
  {
    entryPoint: 'src/utilities/index.ts',
    outfile: 'utilities.esm.js',
  },
  {
    entryPoint: 'src/constants.ts',
    outfile: 'constants.esm.js',
  },
];

const getBase = (entryPoint) => ({
  entryPoints: [entryPoint],
  bundle: true,
  banner: {js: apacheLicense()},
  define: {
    'process.env.NODE_ENV': JSON.stringify('production'),
  },
});

function nodeEsm(base, outfile) {
  return build({
    ...base,
    platform: 'node',
    packages: 'external',
    target: npmTarget,
    outfile: `dist/${outfile}`,
    format: 'esm',
  });
}

function browserEsm(base, outfile) {
  const replaceBuenoImport = {
    name: 'replace-bueno-import',
    setup(build) {
      build.onResolve({filter: /^@coveo\/bueno$/}, () => {
        return {path: buenoPath, external: true};
      });
    },
  };

  return build({
    ...base,
    platform: 'browser',
    target: cdnTargets.shopify,
    outfile: `cdn/${outfile}`,
    format: 'esm',
    watch: isDevMode,
    minify: isCDN,
    sourcemap: isCDN,
    external: [buenoPath],
    plugins: isCDN ? [replaceBuenoImport] : [],
  });
}

async function main() {
  await Promise.all(
    entries.flatMap(async ({entryPoint, outfile}) => {
      const base = getBase(entryPoint);
      return [nodeEsm(base, outfile), browserEsm(base, outfile)];
    })
  );
}

main();
