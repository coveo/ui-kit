import {mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {dirname, join, relative, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gzipSync} from 'node:zlib';
import {build} from 'vite';
import {scenarios} from './scenarios.mjs';

const packageDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const repoRoot = resolve(packageDir, '../..');
/**
 * Entry files live under this package's `node_modules` so that they resolve every
 * `@coveo/*` package by name, through its `exports` and `sideEffects` fields, like a
 * customer's code would.
 */
const entriesDir = join(packageDir, 'node_modules', '.tree-shaking');
const verbose = process.argv.includes('--verbose');
const only = process.argv.find((arg) => arg.startsWith('--only='))?.slice('--only='.length);

/**
 * @param {string} id
 */
function displayModuleId(id) {
  if (id.startsWith('\0')) {
    return `(bundler runtime) ${id.slice(1)}`;
  }
  // Scenario patterns use `/`, which `relative` replaces with a backslash on Windows.
  const path = relative(repoRoot, id.replace(/\?.*$/, '')).split(sep).join('/');
  return path.replace(/^(?:\.\.\/)*node_modules\/\.pnpm\/[^/]+\/node_modules\//, 'node_modules/');
}

/**
 * @param {number} bytes
 */
function formatBytes(bytes) {
  return bytes < 1000 ? `${bytes} B` : `${(bytes / 1000).toFixed(2)} kB`;
}

/**
 * @param {import('./scenarios.mjs').Scenario['external']} external
 */
function isExternal(external = []) {
  return (/** @type {string} */ id) =>
    external.some((name) => id === name || id.startsWith(`${name}/`));
}

/**
 * Bundles the scenario's entry for production and returns what the initial load keeps:
 * the entry chunk and the chunks it imports statically, without the lazy chunks.
 *
 * @param {import('./scenarios.mjs').Scenario} scenario
 */
async function bundle(scenario) {
  if (scenario.builtFile) {
    // The page fetches the file and every chunk it imports statically before running it.
    const files = [scenario.builtFile];
    for (const file of files) {
      const code = readFileSync(file, 'utf8');
      for (const [, specifier] of code.matchAll(
        /(?:\bfrom|\bimport)\s*["'](\.{1,2}\/[^"']+)["']/g
      )) {
        const imported = resolve(dirname(file), specifier);
        if (!files.includes(imported)) {
          files.push(imported);
        }
      }
    }
    const contents = files.map((file) => readFileSync(file, 'utf8'));
    return {
      code: contents.join(''),
      bytes: contents.reduce((total, code) => total + Buffer.byteLength(code), 0),
      gzip: contents.reduce((total, code) => total + gzipSync(code).length, 0),
      keptModules: files
        .map(
          (file, index) =>
            /** @type {[string, number]} */ ([displayModuleId(file), contents[index].length])
        )
        .sort(([, a], [, b]) => b - a),
    };
  }

  const entryFile = join(entriesDir, `${scenario.name.replace(/[^a-z0-9]+/gi, '-')}.js`);
  writeFileSync(entryFile, `${scenario.code}\n`);

  const result = /** @type {import('vite').Rollup.RollupOutput} */ (
    await build({
      configFile: false,
      root: packageDir,
      logLevel: 'silent',
      mode: 'production',
      resolve: {alias: scenario.alias},
      build: {
        write: false,
        minify: true,
        modulePreload: false,
        copyPublicDir: false,
        reportCompressedSize: false,
        rollupOptions: {
          input: entryFile,
          external: isExternal(scenario.external),
          preserveEntrySignatures: 'strict',
        },
      },
    })
  );

  const chunks = result.output.filter((output) => output.type === 'chunk');
  const byFileName = new Map(chunks.map((chunk) => [chunk.fileName, chunk]));
  const entry = chunks.find((chunk) => chunk.isEntry);
  if (!entry) {
    throw new Error(`Vite produced no entry chunk for "${scenario.name}".`);
  }
  const initialChunks = new Set([entry]);
  for (const chunk of initialChunks) {
    for (const fileName of chunk.imports) {
      const imported = byFileName.get(fileName);
      if (imported) {
        initialChunks.add(imported);
      }
    }
  }

  /** @type {Map<string, number>} */
  const keptModules = new Map();
  const cssFiles = new Set();
  let code = '';
  // Browsers download and decompress each file separately, so each one is gzipped on its own.
  let gzip = 0;
  for (const chunk of initialChunks) {
    code += chunk.code;
    gzip += gzipSync(chunk.code).length;
    const importedCss = chunk.viteMetadata?.importedCss ?? new Set();
    for (const cssFile of importedCss) {
      cssFiles.add(cssFile);
    }
    for (const [id, info] of Object.entries(chunk.modules)) {
      if (resolve(id).startsWith(entriesDir)) {
        continue;
      }
      // Vite moves stylesheets out of the JavaScript chunk into the CSS files it lists in
      // `importedCss`, so a kept stylesheet renders 0 bytes of JavaScript.
      const isExtractedCss = importedCss.size > 0 && id.endsWith('.css');
      if (info.renderedLength > 0 || isExtractedCss) {
        keptModules.set(displayModuleId(id), info.renderedLength);
      }
    }
  }
  for (const asset of result.output) {
    if (asset.type === 'asset' && cssFiles.has(asset.fileName)) {
      code += asset.source.toString();
      gzip += gzipSync(asset.source).length;
    }
  }
  return {
    code,
    bytes: Buffer.byteLength(code),
    gzip,
    keptModules: [...keptModules].sort(([, a], [, b]) => b - a),
  };
}

/**
 * @param {import('./scenarios.mjs').Scenario} scenario
 * @param {Awaited<ReturnType<typeof bundle>>} result
 */
function findProblems(scenario, result) {
  const problems = [];
  const limit = scenario.limitKB * 1000;
  if (result.gzip > limit) {
    problems.push(
      `gzipped size ${formatBytes(result.gzip)} is over the ${formatBytes(limit)} limit`
    );
  }
  for (const pattern of scenario.mustNotInclude ?? []) {
    const kept = result.keptModules.filter(([id]) => pattern.test(id));
    if (kept.length) {
      problems.push(
        `kept ${kept.length} module(s) matching ${pattern} that should have been dropped:`,
        ...kept.slice(0, 10).map(([id]) => `    ${id}`),
        ...(kept.length > 10 ? [`    … and ${kept.length - 10} more`] : [])
      );
    }
  }
  for (const pattern of scenario.mustContain ?? []) {
    if (!pattern.test(result.code)) {
      problems.push(`the bundle has no code matching ${pattern}`);
    }
  }
  for (const pattern of scenario.mustInclude ?? []) {
    if (!result.keptModules.some(([id]) => pattern.test(id))) {
      problems.push(`dropped every module matching ${pattern}, whose side effects must be kept`);
    }
  }
  return problems;
}

/**
 * @param {Awaited<ReturnType<typeof bundle>>['keptModules']} keptModules
 * @param {number} count
 */
function printKeptModules(keptModules, count) {
  console.log(`  ${keptModules.length} module(s) kept, largest first (bytes before minification):`);
  for (const [id, bytes] of keptModules.slice(0, count)) {
    console.log(`    ${String(bytes).padStart(8)}  ${id}`);
  }
  if (keptModules.length > count) {
    console.log(
      `    … and ${keptModules.length - count} more (run with --verbose to list them all)`
    );
  }
}

async function run() {
  rmSync(entriesDir, {recursive: true, force: true});
  mkdirSync(entriesDir, {recursive: true});

  const selected = scenarios.filter((scenario) => !only || scenario.name.includes(only));
  const rows = [];
  let failed = 0;
  for (const scenario of selected) {
    const result = await bundle(scenario);
    const problems = findProblems(scenario, result);
    const status = problems.length === 0 ? 'pass' : scenario.pending ? 'pending' : 'FAIL';
    if (status === 'FAIL') {
      failed++;
    }
    rows.push({scenario, result, status});

    console.log(
      `${status.padEnd(7)} ${scenario.name}: ${formatBytes(result.gzip)} gzipped (limit ${formatBytes(scenario.limitKB * 1000)}), ${formatBytes(result.bytes)} minified, ${result.keptModules.length} module(s)`
    );
    if (problems.length) {
      for (const problem of problems) {
        console.log(`  ${problem}`);
      }
      if (scenario.pending) {
        console.log(`  Not failing: ${scenario.pending}`);
      }
    }
    if (verbose || status === 'FAIL') {
      printKeptModules(result.keptModules, verbose ? Infinity : 25);
    }
  }

  if (process.env.GITHUB_STEP_SUMMARY) {
    const table = [
      '### Tree-shaking',
      '',
      '| scenario | status | gzipped | limit | minified | modules |',
      '| --- | --- | ---: | ---: | ---: | ---: |',
      ...rows.map(
        ({scenario, result, status}) =>
          `| ${scenario.name} | ${status} | ${formatBytes(result.gzip)} | ${formatBytes(scenario.limitKB * 1000)} | ${formatBytes(result.bytes)} | ${result.keptModules.length} |`
      ),
      '',
    ].join('\n');
    writeFileSync(process.env.GITHUB_STEP_SUMMARY, table, {flag: 'a'});
  }

  rmSync(entriesDir, {recursive: true, force: true});
  if (failed) {
    console.error(`\n${failed} tree-shaking scenario(s) failed.`);
    process.exit(1);
  }
}

await run();
