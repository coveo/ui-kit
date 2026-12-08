import assert from 'node:assert/strict';
import {describe, it} from 'node:test';
import {
  applyIgnores,
  attwFindings,
  ignoresFor,
  publintFindings,
  validateIgnores,
} from './findings.mjs';
import {ignores} from './ignores.mjs';

const cjsResolvesToEsm = {kind: 'CJSResolvesToESM', entrypoint: '.', resolutionKind: 'node16-cjs'};
const noResolution = {kind: 'NoResolution', entrypoint: './sub', resolutionKind: 'node10'};

const modes = ['node10', 'node16-cjs', 'node16-esm', 'bundler'];

const analysis = (problems) => {
  const resolutionsFor = (subpath) =>
    Object.fromEntries(
      modes.map((mode) => [
        mode,
        {
          visibleProblems: problems.flatMap((problem, index) =>
            problem.entrypoint === subpath && problem.resolutionKind === mode ? [index] : []
          ),
        },
      ])
    );
  return {
    packageName: 'pkg',
    packageVersion: '1.0.0',
    types: {kind: 'included'},
    entrypoints: {
      '.': {subpath: '.', resolutions: resolutionsFor('.')},
      './sub': {subpath: './sub', resolutions: resolutionsFor('./sub')},
    },
    problems,
  };
};

describe('attwFindings', () => {
  it('reports one finding per rule, entry point and resolution mode', () => {
    const findings = attwFindings(analysis([cjsResolvesToEsm, noResolution]));

    assert.deepEqual(
      findings.map(({rule, entrypoint, mode}) => ({rule, entrypoint, mode})),
      [
        {rule: 'cjs-resolves-to-esm', entrypoint: '.', mode: 'node16-cjs'},
        {rule: 'no-resolution', entrypoint: './sub', mode: 'node10'},
      ]
    );
  });

  it('reports a problem that no entry point shows under the * entry point and mode', () => {
    const findings = attwFindings(analysis([{kind: 'FalseCJS'}]));

    assert.deepEqual(
      findings.map(({rule, entrypoint, mode}) => ({rule, entrypoint, mode})),
      [{rule: 'false-cjs', entrypoint: '*', mode: '*'}]
    );
  });

  it('reports a package with no types as a single no-types finding', () => {
    const findings = attwFindings({packageName: 'pkg', packageVersion: '1.0.0', types: false});

    assert.deepEqual(
      findings.map(({rule}) => rule),
      ['no-types']
    );
  });
});

describe('publintFindings', () => {
  it('keeps every message, suggestions included', () => {
    const findings = publintFindings(
      [{code: 'USE_LICENSE', type: 'suggestion', path: ['name'], args: {}}],
      {format: () => 'add a license', formatPath: (path) => path.join('.')}
    );

    assert.deepEqual(findings, [
      {
        tool: 'publint',
        rule: 'USE_LICENSE',
        level: 'suggestion',
        path: 'name',
        message: 'add a license',
      },
    ]);
  });
});

describe('applyIgnores', () => {
  const finding = (overrides) => ({
    tool: 'attw',
    rule: 'false-cjs',
    entrypoint: '.',
    mode: 'node16-esm',
    ...overrides,
  });

  it('fails a finding that no ignore matches', () => {
    const {failures} = applyIgnores([finding()], {shared: [], scoped: []});

    assert.equal(failures.length, 1);
  });

  it('ignores a finding only when every field the ignore sets matches', () => {
    const scoped = [{tool: 'attw', rule: 'false-cjs', mode: 'node16-cjs', reason: 'r'}];

    const {failures, ignored} = applyIgnores([finding(), finding({mode: 'node16-cjs'})], {
      shared: [],
      scoped,
    });

    assert.deepEqual(failures, [finding()]);
    assert.equal(ignored.length, 1);
  });

  it('does not let an ignore for one tool cover the other', () => {
    const scoped = [{tool: 'publint', rule: 'false-cjs', reason: 'r'}];

    const {failures} = applyIgnores([finding()], {shared: [], scoped});

    assert.equal(failures.length, 1);
  });

  it('reports a package-scoped ignore that matches nothing as unused', () => {
    const stale = {tool: 'attw', rule: 'no-resolution', reason: 'r'};

    const {unused} = applyIgnores([], {shared: [], scoped: [stale]});

    assert.deepEqual(unused, [stale]);
  });

  it('never reports a shared ignore as unused', () => {
    const {unused} = applyIgnores(
      [],
      ignoresFor({'*': [{tool: 'attw', mode: 'node10', reason: 'r'}]}, 'pkg')
    );

    assert.deepEqual(unused, []);
  });
});

describe('validateIgnores', () => {
  it('accepts the recorded ignores', () => {
    assert.deepEqual(validateIgnores(ignores), []);
  });

  it('rejects an ignore without a reason, an unknown rule or mode, or a catch-all', () => {
    const errors = validateIgnores({
      pkg: [
        {tool: 'attw', rule: 'false-cjs'},
        {tool: 'attw', rule: 'not-a-rule', reason: 'r'},
        {tool: 'attw', mode: 'node12', reason: 'r'},
        {tool: 'publint', reason: 'r'},
      ],
    });

    assert.equal(errors.length, 4);
  });
});
