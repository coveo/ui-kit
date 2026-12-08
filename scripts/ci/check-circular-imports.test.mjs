import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join, resolve} from 'node:path';
import {after, describe, it} from 'node:test';
import ts from 'typescript';
import {
  buildGraph,
  compareWithBaseline,
  findLoopGroups,
  listCheckedPackages,
  newCycleChain,
  sourcesFor,
} from './check-circular-imports.mjs';

const root = mkdtempSync(join(tmpdir(), 'circular-imports-fixtures-'));
after(() => rmSync(root, {recursive: true, force: true}));

/**
 * @param {Record<string, string>} files
 * @param {string} [parent]
 */
function fixture(files, parent = root) {
  mkdirSync(parent, {recursive: true});
  const dir = mkdtempSync(join(parent, 'pkg-'));
  const tsconfig = {compilerOptions: {module: 'nodenext', moduleResolution: 'nodenext'}};
  writeFileSync(join(dir, 'tsconfig.json'), JSON.stringify(tsconfig));
  for (const [file, content] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, file)), {recursive: true});
    writeFileSync(join(dir, file), content);
  }
  return dir;
}

/**
 * @param {string} dir
 */
const loopGroups = (dir) => findLoopGroups(buildGraph(dir));

describe('findLoopGroups', () => {
  it('groups the files of a runtime cycle and reports its full chain', () => {
    const dir = fixture({
      'src/c.ts': "import {a} from './a.js';\nexport const c = () => a;\n",
      'src/a.ts': "import {b} from './b.js';\nexport const a = () => b;\n",
      'src/b.ts': "import {c} from './c.js';\nexport const b = () => c;\n",
    });
    const graph = buildGraph(dir);
    const group = ['src/a.ts', 'src/b.ts', 'src/c.ts'];
    assert.deepEqual(findLoopGroups(graph), [group]);
    assert.equal(newCycleChain(graph, group, []), 'src/a.ts -> src/b.ts -> src/c.ts -> src/a.ts');
  });

  it('catches a cycle that a depth-first walk would hide behind another one', () => {
    const dir = fixture({
      'src/a.ts': "import './b.js';\nimport './c.js';\nexport const a = 1;\n",
      'src/b.ts': "import './a.js';\nexport const b = 1;\n",
      'src/c.ts': "import './b.js';\nexport const c = 1;\n",
    });
    const graph = buildGraph(dir);
    const [group] = findLoopGroups(graph);
    assert.deepEqual(group, ['src/a.ts', 'src/b.ts', 'src/c.ts']);
    const {added} = compareWithBaseline({groups: [group], baseline: [['src/a.ts', 'src/b.ts']]});
    assert.deepEqual(added, [group]);
    assert.equal(
      newCycleChain(graph, group, [['src/a.ts', 'src/b.ts']]),
      'src/a.ts -> src/c.ts -> src/b.ts -> src/a.ts'
    );
  });

  it('reports the new import when it merges two baselined groups', () => {
    const dir = fixture({
      'src/a.ts': "import './b.js';\nexport const a = 1;\n",
      'src/b.ts': "import './a.js';\nimport './c.js';\nexport const b = 1;\n",
      'src/c.ts': "import './d.js';\nexport const c = 1;\n",
      'src/d.ts': "import './c.js';\nimport './a.js';\nexport const d = 1;\n",
    });
    const graph = buildGraph(dir);
    const [group] = findLoopGroups(graph);
    const baseline = [
      ['src/a.ts', 'src/b.ts'],
      ['src/c.ts', 'src/d.ts'],
    ];
    assert.deepEqual(compareWithBaseline({groups: [group], baseline}).added, [group]);
    assert.equal(
      newCycleChain(graph, group, baseline),
      'src/b.ts -> src/c.ts -> src/d.ts -> src/a.ts -> src/b.ts'
    );
  });

  it('ignores imports TypeScript erases', () => {
    const dir = fixture({
      'src/a.ts': "import {b} from './b.js';\nexport type A = number;\nexport const a = b;\n",
      'src/b.ts': [
        "import type {A} from './a.js';",
        "import {type A as A2} from './a.js';",
        "import {A as A3} from './a.js';",
        'export const b = 1;',
        'export type B = A | A2 | A3;',
        '',
      ].join('\n'),
    });
    assert.deepEqual(loopGroups(dir), []);
  });

  it('still checks a package whose checkout path has a `test` folder', () => {
    const dir = fixture(
      {
        'src/a.ts': "import {b} from './b.js';\nexport const a = () => b;\n",
        'src/b.ts': "import {a} from './a.js';\nexport const b = () => a;\n",
        'src/test/helper.ts': "import {a} from '../a.js';\nexport const h = a;\n",
      },
      join(root, 'test', 'ui-kit')
    );
    assert.deepEqual(loopGroups(dir), [['src/a.ts', 'src/b.ts']]);
  });

  it('ignores dynamic imports', () => {
    const dir = fixture({
      'src/a.ts': "import {b} from './b.js';\nexport const a = () => b;\n",
      'src/b.ts': "export const b = () => import('./a.js');\n",
    });
    assert.deepEqual(loopGroups(dir), []);
  });

  it('ignores cycles between unpublished files', () => {
    /** @type {Record<string, string>} */
    const files = {};
    const pairs = [
      ['src/x.test.ts', 'src/y.test.ts'],
      ['src/x.spec.ts', 'src/y.spec.ts'],
      ['src/x.stories.ts', 'src/y.stories.ts'],
      ['src/x.test-utils.ts', 'src/y.test-utils.ts'],
      ['src/test/x.ts', 'src/test/y.ts'],
      ['src/__tests__/x.ts', 'src/__tests__/y.ts'],
      ['src/__mocks__/x.ts', 'src/__mocks__/y.ts'],
      ['src/e2e/x.ts', 'src/e2e/y.ts'],
    ];
    for (const [x, y] of pairs) {
      const name = (file) => `./${file.split('/').pop().replace(/\.ts$/, '.js')}`;
      files[x] = `import {y} from '${name(y)}';\nexport const x = () => y;\n`;
      files[y] = `import {x} from '${name(x)}';\nexport const y = () => x;\n`;
    }
    assert.deepEqual(loopGroups(fixture(files)), []);
  });

  it('would report those cycles in published files', () => {
    const dir = fixture({
      'src/x.ts': "import {y} from './y.js';\nexport const x = () => y;\n",
      'src/y.ts': "import {x} from './x.js';\nexport const y = () => x;\n",
    });
    assert.deepEqual(loopGroups(dir), [['src/x.ts', 'src/y.ts']]);
  });
});

describe('compareWithBaseline', () => {
  const ab = ['a', 'b'];
  const abc = ['a', 'b', 'c'];
  const de = ['d', 'e'];

  it('passes when the loop groups match the baseline', () => {
    assert.deepEqual(compareWithBaseline({groups: [abc], baseline: [abc]}), {
      added: [],
      outdated: [],
      pruned: [abc],
      addedToBaseline: [],
    });
  });

  it('reports a new group and a group that gains a file', () => {
    assert.deepEqual(compareWithBaseline({groups: [abc, de], baseline: [ab]}).added, [abc, de]);
  });

  it('lets a group shrink, and prunes the baseline down to it', () => {
    const result = compareWithBaseline({groups: [ab], baseline: [abc]});
    assert.deepEqual(result.added, []);
    assert.deepEqual(result.outdated, [abc]);
    assert.deepEqual(result.pruned, [ab]);
  });

  it('reports baseline entries outside the base baseline', () => {
    const result = compareWithBaseline({
      groups: [abc, de],
      baseline: [abc, de],
      baseBaseline: [abc],
    });
    assert.deepEqual(result.added, []);
    assert.deepEqual(result.addedToBaseline, [de]);
    assert.deepEqual(
      compareWithBaseline({groups: [ab], baseline: [ab], baseBaseline: [abc]}).addedToBaseline,
      []
    );
  });
});

describe('lint rules', () => {
  it('forbid the imports that dpdm erases but a verbatimModuleSyntax build keeps', () => {
    const dir = fixture({
      'src/b.ts': [
        "import {type A} from './a.js';",
        "import {Engine} from './engine.js';",
        "export {type C} from './c.js';",
        'export const b = (engine: Engine, a: A) => [engine, a];',
        '',
      ].join('\n'),
    });
    const repoRoot = resolve(import.meta.dirname, '..', '..');
    const {stdout} = spawnSync(
      process.execPath,
      [
        join(repoRoot, 'node_modules', 'oxlint', 'bin', 'oxlint'),
        '-c',
        join(repoRoot, '.oxlintrc.json'),
        '-A',
        'all',
        '-D',
        'typescript/no-import-type-side-effects',
        '-D',
        'typescript/consistent-type-imports',
        '-D',
        'ui-kit/no-export-type-side-effects',
        join(dir, 'src/b.ts'),
      ],
      {encoding: 'utf8'}
    );
    for (const rule of [
      'no-import-type-side-effects',
      'consistent-type-imports',
      'no-export-type-side-effects',
    ]) {
      assert.match(stdout, new RegExp(`\\(${rule}\\)`), `${rule} didn't report`);
    }
  });
});

describe('sourcesFor', () => {
  it('adds the source files package.json publishes as bin or main', () => {
    const dir = fixture({
      'package.json': JSON.stringify({bin: './cli.js', main: 'dist/index.js'}),
      'cli.js': "import './lib/run.js';\n",
      'lib/run.js': "import '../cli.js';\n",
    });
    assert.deepEqual(sourcesFor(dir, 'fixture'), ['cli.js']);
    assert.deepEqual(findLoopGroups(buildGraph(dir, sourcesFor(dir, 'fixture'))), [
      ['cli.js', 'lib/run.js'],
    ]);
  });
});

describe('checked packages', () => {
  it('enable isolatedModules, so tsc rejects a type re-export that -T would keep', () => {
    const missing = listCheckedPackages()
      .map(({path}) => join(path, 'tsconfig.json'))
      .filter((tsconfig) => existsSync(tsconfig))
      .filter((tsconfig) => {
        const {config} = ts.readConfigFile(tsconfig, ts.sys.readFile);
        const {options} = ts.parseJsonConfigFileContent(config, ts.sys, dirname(tsconfig));
        return !options.isolatedModules && !options.verbatimModuleSyntax;
      });
    assert.deepEqual(missing, []);
  });
});
