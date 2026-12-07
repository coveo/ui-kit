#!/usr/bin/env node
/**
 * Fails when the source of a published package has a runtime circular import
 * that isn't in the package's baseline, or when a baseline entry no longer
 * exists, so baselines only shrink.
 *
 * Runtime means what the package's build emits: each TypeScript file is
 * transpiled with the package's own compiler options, so `import type`,
 * `export type` and imports only used as types are ignored, while
 * `import {type X}` still counts under `verbatimModuleSyntax`, which emits it
 * as `import {}`, and so does a type that `emitDecoratorMetadata` emits. Dynamic `import()` calls are ignored too, since they
 * don't create a module evaluation cycle.
 *
 * Baselines live in `<package>/circular-imports.baseline.json`; a missing
 * file means the package has no known cycle.
 *
 * Usage:
 *   pnpm run circular-imports:check  check every published package
 *   pnpm run circular-imports:prune  remove fixed cycles from the baselines
 *
 * With `--base <ref>`, as in CI, it also fails on a baseline entry that isn't
 * in that ref's baseline, so a cycle can't be added together with its entry.
 */
import {execFileSync} from 'node:child_process';
import {appendFileSync, existsSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {dirname, join, relative, resolve, sep} from 'node:path';
import {parseDependencyTree} from 'dpdm';
import ts from 'typescript';

const BASELINE_FILE = 'circular-imports.baseline.json';
const MAX_CYCLES_PER_PACKAGE = 5000;
const MAX_WALK_STEPS_PER_PACKAGE = 1_000_000;

const DEFAULT_SOURCES = ['src/**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}'];

/**
 * Packages whose published source isn't under `src/`, or whose build doesn't
 * emit with `tsconfig.json`.
 * `lwc` resolves Salesforce `c/<name>` imports to the component's module.
 */
const SOURCE_OVERRIDES = {
  '@coveo/headless': {emitTsconfig: 'tsconfig.build-esm.json'},
  '@coveo/create-atomic': {sources: [...DEFAULT_SOURCES, 'index.mjs']},
  '@coveo/create-atomic-component': {sources: ['index.js']},
  '@coveo/create-atomic-component-project': {sources: ['index.js']},
  '@coveo/create-atomic-result-component': {sources: ['index.js']},
  '@coveo/create-atomic-rollup-plugin': {sources: ['index.ts']},
  '@coveo/quantic': {sources: ['force-app/main/default/lwc/**/*.js'], lwc: true},
};

const NOT_PUBLISHED =
  /(^|\/)(node_modules|__tests__|__mocks__|e2e|test|testUtils)\/|\.(test|spec|test-d|stories|e2e|test-utils)\.[cm]?[jt]sx?$/;

const repoRoot = resolve(import.meta.dirname, '..', '..');
const prune = process.argv.includes('--prune');
const baseArgIndex = process.argv.indexOf('--base');
const baseRef = baseArgIndex === -1 ? null : process.argv[baseArgIndex + 1];
if (baseArgIndex !== -1 && !baseRef) {
  throw new Error('--base needs a git ref.');
}

/**
 * @param {string[]} args
 */
function git(args) {
  return execFileSync('git', args, {cwd: repoRoot, encoding: 'utf8'});
}

/**
 * Returns `null` only when the file doesn't exist at `ref`; any other git
 * failure throws, so the base comparison can't be skipped by accident.
 *
 * @param {string} ref
 * @param {string} path
 * @returns {string | null}
 */
function readFileAtRef(ref, path) {
  if (git(['ls-tree', '--name-only', ref, '--', path]).trim() === '') {
    return null;
  }
  return git(['show', `${ref}:${path}`]);
}

if (baseRef !== null) {
  try {
    git(['rev-parse', '--verify', '--quiet', `${baseRef}^{commit}`]);
  } catch {
    throw new Error(`--base ${baseRef} isn't a commit available in this clone.`);
  }
}

const compareWithBase =
  baseRef !== null &&
  readFileAtRef(baseRef, toPosix(relative(repoRoot, import.meta.filename))) !== null;
if (baseRef !== null && !compareWithBase) {
  console.info(`The check doesn't exist on ${baseRef} yet, so baselines aren't compared with it.`);
}

function listPublishedPackages() {
  const workspacePackages = JSON.parse(
    execFileSync('pnpm', ['list', '--recursive', '--json', '--depth=-1'], {
      cwd: repoRoot,
      encoding: 'utf8',
    })
  );
  return workspacePackages
    .filter(
      ({name, path, private: isPrivate}) =>
        name && !isPrivate && relative(repoRoot, path).startsWith(`packages${sep}`)
    )
    .map(({name, path}) => ({name, path}))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * @param {string} path
 */
function toPosix(path) {
  return path.split(sep).join('/');
}

/**
 * @param {string} request
 * @param {Set<string>} files
 */
function resolveLwcImport(request, files) {
  const match = /^c\/(\w+)$/.exec(request);
  if (!match) {
    return null;
  }
  const id = `force-app/main/default/lwc/${match[1]}/${match[1]}.js`;
  return files.has(id) ? id : null;
}

/**
 * Reads the compiler options the package builds with, keeping ES module
 * output so the emitted imports can be read back.
 *
 * @param {string} tsconfigPath
 * @returns {ts.CompilerOptions}
 */
function readEmitOptions(tsconfigPath) {
  let options = {};
  if (existsSync(tsconfigPath)) {
    const {config, error} = ts.readConfigFile(tsconfigPath, ts.sys.readFile);
    if (error) {
      throw new Error(ts.flattenDiagnosticMessageText(error.messageText, '\n'));
    }
    ({options} = ts.parseJsonConfigFileContent(config, ts.sys, dirname(tsconfigPath)));
  }
  return {
    ...options,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.Preserve,
    noEmit: false,
    declaration: false,
    emitDeclarationOnly: false,
    sourceMap: false,
    inlineSourceMap: false,
  };
}

/**
 * Lists the module specifiers a file still imports or re-exports statically
 * once its build has erased the types.
 *
 * @param {string} file
 * @param {ts.CompilerOptions} compilerOptions
 * @returns {Set<string>}
 */
function emittedStaticRequests(file, compilerOptions) {
  const code = readFileSync(file, 'utf8');
  const {outputText} = ts.transpileModule(code, {fileName: file, compilerOptions});
  const emitted = ts.createSourceFile(file, outputText, ts.ScriptTarget.ESNext);
  const requests = new Set();
  for (const statement of emitted.statements) {
    if (
      (ts.isImportDeclaration(statement) || ts.isExportDeclaration(statement)) &&
      statement.moduleSpecifier &&
      ts.isStringLiteral(statement.moduleSpecifier)
    ) {
      requests.add(statement.moduleSpecifier.text);
    }
  }
  return requests;
}

/**
 * @param {{name: string, path: string}} pkg
 * @returns {Promise<Map<string, string[]>>}
 */
async function buildRuntimeGraph(pkg) {
  const override = SOURCE_OVERRIDES[pkg.name] ?? {};
  const tsconfig = join(pkg.path, 'tsconfig.json');
  const emitOptions = readEmitOptions(join(pkg.path, override.emitTsconfig ?? 'tsconfig.json'));
  const tree = await parseDependencyTree(override.sources ?? DEFAULT_SOURCES, {
    cwd: pkg.path,
    context: pkg.path,
    tsconfig: existsSync(tsconfig) ? tsconfig : undefined,
    transform: false,
    skipDynamicImports: true,
    exclude: {test: (id) => NOT_PUBLISHED.test(toPosix(relative(pkg.path, id)))},
  });

  const ids = Object.keys(tree).filter((id) => tree[id] !== null && !id.startsWith('..'));
  const files = new Set(ids.map(toPosix));
  const graph = new Map();
  for (const id of ids) {
    const runtimeRequests = /\.d\.[cm]?ts$/.test(id)
      ? new Set()
      : /\.[cm]?tsx?$/.test(id)
        ? emittedStaticRequests(join(pkg.path, id), emitOptions)
        : null;
    const targets = new Set();
    for (const dependency of tree[id]) {
      if (
        runtimeRequests &&
        dependency.kind !== 'CommonJS' &&
        !runtimeRequests.has(dependency.request)
      ) {
        continue;
      }
      const target = dependency.id
        ? toPosix(dependency.id)
        : override.lwc
          ? resolveLwcImport(dependency.request, files)
          : null;
      if (target && files.has(target)) {
        targets.add(target);
      }
    }
    graph.set(toPosix(id), [...targets].sort());
  }
  return graph;
}

/**
 * @param {Map<string, string[]>} graph
 * @returns {string[][]}
 */
function stronglyConnectedComponents(graph) {
  let nextIndex = 0;
  const index = new Map();
  const lowLink = new Map();
  const stack = [];
  const onStack = new Set();
  const components = [];

  // Iterative Tarjan, so deep import chains can't overflow the call stack.
  for (const root of graph.keys()) {
    if (index.has(root)) {
      continue;
    }
    const work = [{node: root, next: 0}];
    index.set(root, nextIndex);
    lowLink.set(root, nextIndex++);
    stack.push(root);
    onStack.add(root);
    while (work.length) {
      const frame = work[work.length - 1];
      const targets = graph.get(frame.node);
      if (frame.next < targets.length) {
        const target = targets[frame.next++];
        if (!index.has(target)) {
          index.set(target, nextIndex);
          lowLink.set(target, nextIndex++);
          stack.push(target);
          onStack.add(target);
          work.push({node: target, next: 0});
        } else if (onStack.has(target)) {
          lowLink.set(frame.node, Math.min(lowLink.get(frame.node), index.get(target)));
        }
        continue;
      }
      work.pop();
      if (work.length) {
        const parent = work[work.length - 1].node;
        lowLink.set(parent, Math.min(lowLink.get(parent), lowLink.get(frame.node)));
      }
      if (lowLink.get(frame.node) === index.get(frame.node)) {
        const component = [];
        let member;
        do {
          member = stack.pop();
          onStack.delete(member);
          component.push(member);
        } while (member !== frame.node);
        if (component.length > 1 || targets.includes(frame.node)) {
          components.push(component.sort());
        }
      }
    }
  }
  return components;
}

/**
 * Lists every elementary cycle, each starting at its alphabetically first
 * file, so a cycle keeps the same identity whatever order files are walked in.
 *
 * @param {Map<string, string[]>} graph
 * @param {string} packageName
 * @returns {string[]}
 */
function findCycles(graph, packageName) {
  const cycles = [];
  let steps = 0;
  for (const component of stronglyConnectedComponents(graph)) {
    const members = new Set(component);
    for (const start of component) {
      const path = [start];
      const visiting = new Set([start]);
      const walk = (node) => {
        for (const target of graph.get(node)) {
          if (!members.has(target) || target < start) {
            continue;
          }
          if (++steps > MAX_WALK_STEPS_PER_PACKAGE) {
            throw new Error(
              `${packageName}'s import graph is too tangled to list its cycles within ${MAX_WALK_STEPS_PER_PACKAGE} steps.`
            );
          }
          if (target === start) {
            cycles.push([...path, start].join(' -> '));
            if (cycles.length > MAX_CYCLES_PER_PACKAGE) {
              throw new Error(
                `${packageName} has more than ${MAX_CYCLES_PER_PACKAGE} runtime circular imports.`
              );
            }
          } else if (!visiting.has(target)) {
            visiting.add(target);
            path.push(target);
            walk(target);
            path.pop();
            visiting.delete(target);
          }
        }
      };
      walk(start);
    }
  }
  return cycles.sort();
}

/**
 * @param {string} packagePath
 * @returns {string[]}
 */
function readBaseline(packagePath) {
  const file = join(packagePath, BASELINE_FILE);
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')).cycles : [];
}

/**
 * @param {string} packagePath
 * @param {string[]} cycles
 */
function writeBaseline(packagePath, cycles) {
  const file = join(packagePath, BASELINE_FILE);
  if (cycles.length === 0) {
    rmSync(file, {force: true});
    return;
  }
  writeFileSync(file, `${JSON.stringify({cycles}, null, 2)}\n`);
}

function escapeAnnotation(text) {
  return text.replaceAll('%', '%25').replaceAll('\r', '%0D').replaceAll('\n', '%0A');
}

const rows = [];
const newCycles = [];
const fixedCycles = [];
const addedEntries = [];

for (const pkg of listPublishedPackages()) {
  const graph = await buildRuntimeGraph(pkg);
  if (graph.size === 0) {
    throw new Error(
      `No source files found for ${pkg.name}. Add its sources to SOURCE_OVERRIDES in ${relative(repoRoot, import.meta.filename)}.`
    );
  }
  const cycles = findCycles(graph, pkg.name);
  const packageDir = relative(repoRoot, pkg.path);
  const baseline = readBaseline(pkg.path);
  const known = new Set(baseline);
  const current = new Set(cycles);
  const fixed = baseline.filter((cycle) => !current.has(cycle));

  if (prune && fixed.length) {
    writeBaseline(
      pkg.path,
      baseline.filter((cycle) => current.has(cycle))
    );
  }

  rows.push({
    package: pkg.name,
    files: graph.size,
    'runtime cycles': cycles.length,
    baseline: prune ? baseline.length - fixed.length : baseline.length,
  });
  for (const cycle of cycles.filter((cycle) => !known.has(cycle))) {
    newCycles.push({packageDir, name: pkg.name, cycle});
  }
  if (compareWithBase) {
    const baseBaseline = readFileAtRef(baseRef, `${toPosix(packageDir)}/${BASELINE_FILE}`);
    const baseEntries = new Set(baseBaseline ? JSON.parse(baseBaseline).cycles : []);
    for (const cycle of baseline.filter((cycle) => !baseEntries.has(cycle))) {
      addedEntries.push({packageDir, name: pkg.name, cycle});
    }
  }
  if (!prune) {
    for (const cycle of fixed) {
      fixedCycles.push({packageDir, name: pkg.name, cycle});
    }
  }
}

console.table(rows);

const summary = [];

if (newCycles.length) {
  console.error(`\n${newCycles.length} new runtime circular import(s):`);
  summary.push('### New runtime circular imports', '');
  for (const {packageDir, name, cycle} of newCycles) {
    const chain = cycle.split(' -> ');
    console.error(`\n  ${name}\n      ${chain.join('\n   -> ')}`);
    if (process.env.GITHUB_ACTIONS) {
      console.log(
        `::error file=${join(packageDir, chain[0])},title=New circular import::${escapeAnnotation(cycle)}`
      );
    }
    summary.push(`- **${name}** (\`${packageDir}\`): \`${cycle}\``);
  }
  const advice =
    'Break each new cycle, for example by moving the code both modules need to a module of its own. Baselines only shrink: never add a cycle to one.';
  console.error(`\n${advice}`);
  summary.push('', advice, '');
}

if (fixedCycles.length) {
  console.error(`\n${fixedCycles.length} baseline entries no longer exist:`);
  summary.push('### Fixed cycles still in a baseline', '');
  for (const {packageDir, name, cycle} of fixedCycles) {
    console.error(`  ${name}: ${cycle}`);
    if (process.env.GITHUB_ACTIONS) {
      console.log(
        `::error file=${join(packageDir, BASELINE_FILE)},title=Fixed circular import still in baseline::${escapeAnnotation(cycle)}`
      );
    }
    summary.push(`- **${name}**: \`${cycle}\``);
  }
  const advice =
    'Nice work! Remove the fixed cycles from the baseline with `pnpm run circular-imports:prune` and commit the result.';
  console.error(`\n${advice}`);
  summary.push('', advice, '');
}

if (addedEntries.length) {
  console.error(`\n${addedEntries.length} baseline entries aren't in the ${baseRef} baseline:`);
  summary.push('### Cycles added to a baseline', '');
  for (const {packageDir, name, cycle} of addedEntries) {
    console.error(`  ${name}: ${cycle}`);
    if (process.env.GITHUB_ACTIONS) {
      console.log(
        `::error file=${join(packageDir, BASELINE_FILE)},title=Cycle added to baseline::${escapeAnnotation(cycle)}`
      );
    }
    summary.push(`- **${name}**: \`${cycle}\``);
  }
  const advice = 'Baselines only shrink: remove these entries and break the cycles instead.';
  console.error(`\n${advice}`);
  summary.push('', advice, '');
}

if (summary.length && process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${summary.join('\n')}\n`);
}

if (newCycles.length || fixedCycles.length || addedEntries.length) {
  process.exit(1);
}

console.info(
  prune
    ? '\nBaselines pruned; no new runtime circular imports.'
    : '\nNo new runtime circular imports, and every baseline entry still exists.'
);
