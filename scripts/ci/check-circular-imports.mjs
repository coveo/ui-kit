#!/usr/bin/env node
/**
 * Fails when the source of a published package has a runtime circular import
 * that isn't in the package's `circular-imports.baseline.json`, or when a
 * baseline entry no longer exists. With `--base <ref>`, as in CI, it also
 * fails on a baseline entry missing from that ref's baseline, so baselines
 * only shrink. `--prune` removes fixed entries.
 *
 * dpdm transpiles each file first (`-T`), so imports TypeScript erases don't
 * count. `import {type X}` and `export {type X} from` would still be emitted
 * as `import {}` and `export {} from` under `verbatimModuleSyntax`; the
 * `typescript/no-import-type-side-effects` and
 * `ui-kit/no-export-type-side-effects` lint rules forbid them. Dynamic `import()` calls don't create an evaluation cycle
 * and are ignored.
 */
import {execFileSync} from 'node:child_process';
import {
  appendFileSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
  realpathSync,
} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, relative, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const BASELINE_FILE = 'circular-imports.baseline.json';
const DEFAULT_SOURCES = ['src/**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}'];
const SOURCES = {
  '@coveo/create-atomic': [...DEFAULT_SOURCES, 'index.mjs'],
  '@coveo/create-atomic-component': ['index.js'],
  '@coveo/create-atomic-component-project': ['index.js'],
  '@coveo/create-atomic-result-component': ['index.js'],
  '@coveo/create-atomic-rollup-plugin': ['index.ts'],
};
// Quantic's Salesforce `c/<name>` imports can't be resolved by dpdm.
const NOT_CHECKED = new Set(['@coveo/quantic']);
// Matched against the path relative to the package root, with either separator.
const NOT_PUBLISHED =
  '(?:.*[\\\\/])?(?:node_modules|__tests__|__mocks__|e2e|test)[\\\\/]|.*\\.(?:test|spec|test-d|stories|e2e|test-utils)\\.';

const repoRoot = resolve(import.meta.dirname, '..', '..');
const dpdmBin = fileURLToPath(import.meta.resolve('dpdm/lib/bin/dpdm.js'));

/**
 * Starts each cycle at its alphabetically first file, so a cycle keeps the
 * same identity whichever file dpdm reached it from.
 *
 * @param {string[]} cycle
 */
export function formatCycle(cycle) {
  const files = cycle.map((file) => file.replaceAll('\\', '/'));
  const start = files.indexOf([...files].sort()[0]);
  const rotated = [...files.slice(start), ...files.slice(0, start)];
  return [...rotated, rotated[0]].join(' -> ');
}

/**
 * dpdm tests `--exclude` against absolute paths, so the unpublished-file
 * patterns are anchored after the package root: a checkout under a folder
 * such as `/home/test/` doesn't exclude every file. Everything outside the
 * package is excluded too, such as a workspace dependency's `dist/` reached
 * through its `node_modules` symlink.
 *
 * @param {string} packagePath
 */
function excludeFor(packagePath) {
  const inside = realpathSync(packagePath) + sep;
  const root = RegExp.escape(inside);
  return `^(?!${root})|^${root}(?:${NOT_PUBLISHED})`;
}

/**
 * @param {string} packagePath
 * @param {string[]} [sources]
 * @returns {string[]}
 */
export function findCycles(packagePath, sources = DEFAULT_SOURCES) {
  const outDir = mkdtempSync(join(tmpdir(), 'circular-imports-'));
  const output = join(outDir, 'dpdm.json');
  try {
    execFileSync(
      process.execPath,
      [
        dpdmBin,
        ...['-T', '--skip-dynamic-imports', 'circular', '--exclude', excludeFor(packagePath)],
        ...['--no-tree', '--no-warning', '--no-circular', '--no-progress', '-o', output],
        ...sources,
      ],
      {cwd: packagePath, stdio: ['ignore', 'ignore', 'pipe']}
    );
    const {circulars} = JSON.parse(readFileSync(output, 'utf8'));
    return [...new Set(circulars.map(formatCycle))].sort();
  } finally {
    rmSync(outDir, {recursive: true, force: true});
  }
}

/**
 * @param {{cycles: string[], baseline: string[], baseBaseline?: string[] | null}} input
 */
export function compareWithBaseline({cycles, baseline, baseBaseline}) {
  return {
    added: cycles.filter((cycle) => !baseline.includes(cycle)),
    fixed: baseline.filter((cycle) => !cycles.includes(cycle)),
    addedToBaseline: baseBaseline ? baseline.filter((cycle) => !baseBaseline.includes(cycle)) : [],
  };
}

/**
 * Returns `null` when the file doesn't exist at `ref`; any git failure throws,
 * so the base comparison is never skipped by accident.
 *
 * @param {string} ref
 * @param {string} path
 */
function readAtRef(ref, path) {
  const git = (args) => execFileSync('git', args, {cwd: repoRoot, encoding: 'utf8'});
  if (git(['ls-tree', '--name-only', ref, '--', path]).trim() === '') {
    return null;
  }
  return git(['show', `${ref}:${path}`]);
}

function main() {
  const prune = process.argv.includes('--prune');
  const baseIndex = process.argv.indexOf('--base');
  const baseRef = baseIndex === -1 ? null : process.argv[baseIndex + 1];
  const scriptPath = relative(repoRoot, import.meta.filename).replaceAll('\\', '/');
  const compareWithBase = baseRef !== null && readAtRef(baseRef, scriptPath) !== null;
  if (baseRef !== null && !compareWithBase) {
    console.info(
      `The check doesn't exist on ${baseRef} yet, so baselines aren't compared with it.`
    );
  }

  const packages = JSON.parse(
    execFileSync('pnpm', ['list', '--recursive', '--json', '--depth=-1'], {
      cwd: repoRoot,
      encoding: 'utf8',
      // Corepack installs pnpm as `pnpm.cmd` on Windows, which needs a shell.
      shell: process.platform === 'win32',
    })
  ).filter(
    ({name, path, private: isPrivate}) =>
      !isPrivate &&
      !NOT_CHECKED.has(name) &&
      relative(repoRoot, path).replaceAll('\\', '/').startsWith('packages/')
  );

  const rows = [];
  const errors = [];
  for (const {name, path} of packages.sort((a, b) => a.name.localeCompare(b.name))) {
    const dir = relative(repoRoot, path).replaceAll('\\', '/');
    const baselinePath = join(path, BASELINE_FILE);
    const baseline = existsSync(baselinePath)
      ? JSON.parse(readFileSync(baselinePath, 'utf8')).cycles
      : [];
    const cycles = findCycles(path, SOURCES[name]);
    const baseFile = compareWithBase ? readAtRef(baseRef, `${dir}/${BASELINE_FILE}`) : null;
    const {added, fixed, addedToBaseline} = compareWithBaseline({
      cycles,
      baseline,
      baseBaseline: compareWithBase ? (baseFile ? JSON.parse(baseFile).cycles : []) : null,
    });
    if (prune && fixed.length) {
      const kept = baseline.filter((cycle) => !fixed.includes(cycle));
      if (kept.length) {
        writeFileSync(baselinePath, `${JSON.stringify({cycles: kept}, null, 2)}\n`);
      } else {
        rmSync(baselinePath);
      }
    }
    rows.push({package: name, cycles: cycles.length, baseline: baseline.length});
    errors.push(
      ...added.map((cycle) => ({
        dir,
        file: cycle.split(' -> ')[0],
        cycle,
        title: 'New circular import',
      })),
      ...(prune ? [] : fixed).map((cycle) => ({
        dir,
        file: BASELINE_FILE,
        cycle,
        title: 'Fixed cycle still in the baseline: run pnpm run circular-imports:prune',
      })),
      ...addedToBaseline.map((cycle) => ({
        dir,
        file: BASELINE_FILE,
        cycle,
        title: `Cycle added to the baseline, which only shrinks (not in ${baseRef})`,
      }))
    );
  }

  console.table(rows);
  if (errors.length === 0) {
    console.info('No new runtime circular imports, and every baseline entry is current.');
    return;
  }
  for (const {dir, file, cycle, title} of errors) {
    console.error(`\n${title} in ${dir}:\n  ${cycle.split(' -> ').join('\n  -> ')}`);
    if (process.env.GITHUB_ACTIONS) {
      console.log(`::error file=${dir}/${file},title=${title}::${cycle}`);
    }
  }
  if (process.env.GITHUB_STEP_SUMMARY) {
    const lines = errors.map(({dir, cycle, title}) => `- ${title} in \`${dir}\`: \`${cycle}\``);
    appendFileSync(
      process.env.GITHUB_STEP_SUMMARY,
      `### Circular imports\n\n${lines.join('\n')}\n`
    );
  }
  console.error(
    '\nBreak new cycles, for example by moving the code both modules need to a module of its own.'
  );
  process.exitCode = 1;
}

if (resolve(process.argv[1] ?? '') === import.meta.filename) {
  main();
}
