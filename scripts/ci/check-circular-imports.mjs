#!/usr/bin/env node
/**
 * Fails when the source of a published package has a runtime circular import
 * that isn't in the package's `circular-imports.baseline.json`, or when a
 * baseline entry no longer matches. With `--base <ref>`, as in CI, it also
 * fails on a baseline entry that isn't within that ref's baseline, so
 * baselines only shrink. `--prune` rewrites the baseline after a fix.
 *
 * A baseline entry is a group of files that import each other in a loop (a
 * strongly connected component of the import graph), so a new import that
 * creates another cycle through those files only passes if it adds no file.
 *
 * dpdm transpiles each file first (`-T`), so imports TypeScript erases don't
 * count. Three lint rules forbid the forms a `verbatimModuleSyntax` build
 * keeps but `-T` erases: `typescript/no-import-type-side-effects`
 * (`import {type X}`), `ui-kit/no-export-type-side-effects`
 * (`export {type X} from`) and `typescript/consistent-type-imports` (a plain
 * import only used as a type). In the other direction, `-T` keeps a plain
 * re-export of a type that a whole-program `tsc` build erases, so every
 * checked package enables `isolatedModules`, which rejects that form.
 * Dynamic `import()` calls don't create an evaluation cycle and are ignored.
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
// Published from a build output, with no `src/` and no source entry in package.json.
const EXTRA_SOURCES = {'@coveo/create-atomic-rollup-plugin': ['index.ts']};
// Quantic's Salesforce `c/<name>` imports can't be resolved by dpdm. Headless React ships no code.
const NOT_CHECKED = new Set(['@coveo/headless-react', '@coveo/quantic']);
// Matched against the path relative to the package root, with either separator.
const NOT_PUBLISHED =
  '(?:.*[\\\\/])?(?:node_modules|__tests__|__mocks__|e2e|test)[\\\\/]|.*\\.(?:test|spec|test-d|stories|e2e|test-utils)\\.';

const repoRoot = resolve(import.meta.dirname, '..', '..');
const dpdmBin = fileURLToPath(import.meta.resolve('dpdm/lib/bin/dpdm.js'));

/**
 * @param {Map<string, string[]>} graph
 * @returns {string[][]} each group of files that import each other in a loop, sorted
 */
export function findLoopGroups(graph) {
  let next = 0;
  const index = new Map();
  const low = new Map();
  const stack = [];
  const groups = [];
  const visit = (file) => {
    index.set(file, next);
    low.set(file, next++);
    stack.push(file);
    for (const target of graph.get(file)) {
      if (!index.has(target)) {
        visit(target);
        low.set(file, Math.min(low.get(file), low.get(target)));
      } else if (stack.includes(target)) {
        low.set(file, Math.min(low.get(file), index.get(target)));
      }
    }
    if (low.get(file) === index.get(file)) {
      const group = stack.splice(stack.indexOf(file));
      if (group.length > 1 || graph.get(file).includes(file)) {
        groups.push(group.sort());
      }
    }
  };
  for (const file of graph.keys()) {
    if (!index.has(file)) {
      visit(file);
    }
  }
  return groups.sort((a, b) => a.join().localeCompare(b.join()));
}

/**
 * @param {Map<string, string[]>} graph
 * @param {string[]} group
 * @param {string} from
 * @param {string} to
 * @returns {string[]} the shortest import path from `from` to `to` inside `group`
 */
function shortestPath(graph, group, from, to) {
  const previous = new Map([[from, null]]);
  const queue = [from];
  while (queue.length) {
    const file = queue.shift();
    if (file === to) {
      const path = [];
      for (let at = file; at !== null; at = previous.get(at)) {
        path.unshift(at);
      }
      return path;
    }
    for (const target of graph.get(file)) {
      if (group.includes(target) && !previous.has(target)) {
        previous.set(target, file);
        queue.push(target);
      }
    }
  }
  return [from, to];
}

/**
 * The shortest import chain of a cycle that goes through an import no
 * baseline entry accounts for, an import between two files that no entry
 * holds together, so the report points at the new import, even when it
 * merges two baselined groups.
 *
 * @param {Map<string, string[]>} graph
 * @param {string[]} group
 * @param {string[][]} baseline
 */
export function newCycleChain(graph, group, baseline) {
  const edges = group.flatMap((from) =>
    graph
      .get(from)
      .filter((to) => group.includes(to))
      .map((to) => [from, to])
  );
  const [from, to] =
    edges.find(([a, b]) => !baseline.some((entry) => entry.includes(a) && entry.includes(b))) ??
    edges[0];
  return [from, ...shortestPath(graph, group, to, from)].join(' -> ');
}

/**
 * `src/` plus the source files that package.json publishes as `bin` or
 * `main`, such as a CLI entry point at the package root.
 *
 * @param {string} packagePath
 * @param {string} name
 */
export function sourcesFor(packagePath, name) {
  const {bin, main} = JSON.parse(readFileSync(join(packagePath, 'package.json'), 'utf8'));
  const entries = [...(typeof bin === 'string' ? [bin] : Object.values(bin ?? {})), main]
    .filter(Boolean)
    .map((entry) => entry.replace(/^\.\//, ''))
    .filter((entry) => !entry.startsWith('dist/') && existsSync(join(packagePath, entry)));
  return [
    ...(existsSync(join(packagePath, 'src')) ? DEFAULT_SOURCES : []),
    ...new Set(entries),
    ...(EXTRA_SOURCES[name] ?? []),
  ];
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
 * @returns {Map<string, string[]>} each published file and the files it imports statically
 */
export function buildGraph(packagePath, sources = DEFAULT_SOURCES) {
  const outDir = mkdtempSync(join(tmpdir(), 'circular-imports-'));
  const output = join(outDir, 'dpdm.json');
  try {
    execFileSync(
      process.execPath,
      [
        dpdmBin,
        ...['-T', '--exclude', excludeFor(packagePath)],
        ...['--no-tree', '--no-warning', '--no-circular', '--no-progress', '-o', output],
        ...sources,
      ],
      {cwd: packagePath, stdio: ['ignore', 'ignore', 'pipe']}
    );
    const {tree} = JSON.parse(readFileSync(output, 'utf8'));
    const posix = (file) => file.replaceAll('\\', '/');
    const graph = new Map();
    for (const [file, dependencies] of Object.entries(tree)) {
      if (dependencies) {
        const targets = dependencies
          .filter(({id, kind}) => id && tree[id] && kind !== 'DynamicImport')
          .map(({id}) => posix(id));
        graph.set(posix(file), [...new Set(targets)].sort());
      }
    }
    return graph;
  } finally {
    rmSync(outDir, {recursive: true, force: true});
  }
}

const key = (group) => group.join(', ');
const within = (group, entries) =>
  entries.some((entry) => group.every((file) => entry.includes(file)));

/**
 * A group passes when it's within a baseline entry, so fixing part of a
 * baselined loop passes, while a loop that gains a file doesn't.
 *
 * @param {{groups: string[][], baseline: string[][], baseBaseline?: string[][] | null}} input
 */
export function compareWithBaseline({groups, baseline, baseBaseline}) {
  const current = new Set(groups.map(key));
  return {
    added: groups.filter((group) => !within(group, baseline)),
    outdated: baseline.filter((entry) => !current.has(key(entry))),
    pruned: groups.filter((group) => within(group, baseline)),
    addedToBaseline: baseBaseline ? baseline.filter((entry) => !within(entry, baseBaseline)) : [],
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

/**
 * @returns {{name: string, path: string}[]} the published packages the check covers
 */
export function listCheckedPackages() {
  return JSON.parse(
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

  const packages = listCheckedPackages();

  const rows = [];
  const errors = [];
  for (const {name, path} of packages.sort((a, b) => a.name.localeCompare(b.name))) {
    const dir = relative(repoRoot, path).replaceAll('\\', '/');
    const baselinePath = join(path, BASELINE_FILE);
    const baseline = existsSync(baselinePath)
      ? JSON.parse(readFileSync(baselinePath, 'utf8')).cycles
      : [];
    const graph = buildGraph(path, sourcesFor(path, name));
    const groups = findLoopGroups(graph);
    const baseFile = compareWithBase ? readAtRef(baseRef, `${dir}/${BASELINE_FILE}`) : null;
    const {added, outdated, pruned, addedToBaseline} = compareWithBaseline({
      groups,
      baseline,
      baseBaseline: compareWithBase ? (baseFile ? JSON.parse(baseFile).cycles : []) : null,
    });
    if (prune && outdated.length) {
      if (pruned.length) {
        writeFileSync(baselinePath, `${JSON.stringify({cycles: pruned}, null, 2)}\n`);
      } else {
        rmSync(baselinePath);
      }
    }
    rows.push({
      package: name,
      'loop groups': groups.length,
      files: groups.flat().length,
      baseline: baseline.length,
    });
    errors.push(
      ...added.map((group) => {
        const cycle = newCycleChain(graph, group, baseline);
        return {dir, file: cycle.split(' -> ')[0], cycle, title: 'New circular import'};
      }),
      ...(prune ? [] : outdated).map((entry) => ({
        dir,
        file: BASELINE_FILE,
        cycle: key(entry),
        title: 'Outdated baseline entry: run pnpm run circular-imports:prune',
      })),
      ...addedToBaseline.map((entry) => ({
        dir,
        file: BASELINE_FILE,
        cycle: key(entry),
        title: `Baseline entry not within the ${baseRef} baseline, which only shrinks`,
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
