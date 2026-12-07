#!/usr/bin/env node
/**
 * Fails when the source of a published package has a runtime circular import
 * that isn't in the package's baseline, or when a baseline entry no longer
 * exists, so baselines only shrink.
 *
 * Runtime means what remains after TypeScript erases types: `import type`,
 * type-only specifiers and imports only used as types are ignored, as are
 * dynamic `import()` calls, which don't create a module evaluation cycle.
 *
 * Baselines live in `<package>/circular-imports.baseline.json`; a missing
 * file means the package has no known cycle.
 *
 * Usage:
 *   pnpm run circular-imports:check  check every published package
 *   pnpm run circular-imports:prune  remove fixed cycles from the baselines
 */
import {execFileSync} from 'node:child_process';
import {appendFileSync, existsSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {join, relative, resolve, sep} from 'node:path';
import {parseDependencyTree} from 'dpdm';

const BASELINE_FILE = 'circular-imports.baseline.json';
const MAX_CYCLES_PER_PACKAGE = 5000;

const DEFAULT_SOURCES = ['src/**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}'];

/**
 * Packages whose published source isn't under `src/`.
 * `lwc` resolves Salesforce `c/<name>` imports to the component's module.
 */
const SOURCE_OVERRIDES = {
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
 * @param {{name: string, path: string}} pkg
 * @returns {Promise<Map<string, string[]>>}
 */
async function buildRuntimeGraph(pkg) {
  const override = SOURCE_OVERRIDES[pkg.name] ?? {};
  const tree = await parseDependencyTree(override.sources ?? DEFAULT_SOURCES, {
    cwd: pkg.path,
    context: pkg.path,
    transform: true,
    skipDynamicImports: true,
    exclude: {test: (id) => NOT_PUBLISHED.test(relative(pkg.path, id))},
  });

  const files = new Set(
    Object.keys(tree).filter((id) => tree[id] !== null && !id.startsWith('..'))
  );
  const graph = new Map();
  for (const file of files) {
    const targets = new Set();
    for (const dependency of tree[file]) {
      const target =
        dependency.id ?? (override.lwc ? resolveLwcImport(dependency.request, files) : null);
      if (target && files.has(target)) {
        targets.add(target);
      }
    }
    graph.set(file, [...targets].sort());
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

if (summary.length && process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${summary.join('\n')}\n`);
}

if (newCycles.length || fixedCycles.length) {
  process.exit(1);
}

console.info(
  prune
    ? '\nBaselines pruned; no new runtime circular imports.'
    : '\nNo new runtime circular imports, and every baseline entry still exists.'
);
