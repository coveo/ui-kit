// ⚠️  CDN OUTPUT: This build outputs to "cdn/". If you change this path,
// you MUST also update the corresponding "source" field in ui-kit-cd
// (.deployment.config/{commit,dev,prd}.json) and utils/cdn/cdn-packages.mjs.
import {cdnTargets, npmTarget} from '../../scripts/build-targets.mjs';
import {build} from '../../scripts/esbuild/build.mjs';
import {apacheLicense} from '../../scripts/license/apache.mjs';

const devMode = process.argv[2] === 'dev';

/**
 * @type {import('esbuild').BuildOptions}
 */
const base = {
  entryPoints: ['src/index.ts'],
  bundle: true,
  banner: {js: apacheLicense()},
  define: {
    'process.env.NODE_ENV': JSON.stringify('production'),
  },
};

function nodeEsm() {
  return build({
    ...base,
    platform: 'node',
    packages: 'external',
    target: npmTarget,
    outfile: 'dist/bueno.esm.js',
    format: 'esm',
  });
}

function browserEsm() {
  return build({
    ...base,
    platform: 'browser',
    target: cdnTargets.bueno,
    // ⚠️  Changing this filename affects CDN pointer files in ui-kit-cd.
    outfile: 'cdn/bueno.esm.js',
    format: 'esm',
    watch: devMode,
  });
}

// Quantic loads this file with loadScript and reads the Bueno global. Lightning
// Web Security can run the script out of the global scope, so assign it
// explicitly instead of relying on the top-level var. Locker has no globalThis.
function browserGlobal() {
  return build({
    ...base,
    platform: 'browser',
    target: cdnTargets.bueno,
    outfile: 'cdn/bueno.js',
    format: 'iife',
    globalName: 'Bueno',
    footer: {
      js: "(typeof globalThis !== 'undefined' ? globalThis : window).Bueno = Bueno;",
    },
  });
}

async function main() {
  await Promise.all([nodeEsm(), browserEsm(), browserGlobal()]);
}

main();
