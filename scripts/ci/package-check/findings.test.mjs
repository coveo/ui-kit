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
        {rule: 'CJSResolvesToESM', entrypoint: '.', mode: 'node16-cjs'},
        {rule: 'NoResolution', entrypoint: './sub', mode: 'node10'},
      ]
    );
  });

  it('reports a problem that no entry point shows under the * entry point and mode', () => {
    const findings = attwFindings(analysis([{kind: 'FalseCJS'}]));

    assert.deepEqual(
      findings.map(({rule, entrypoint, mode}) => ({rule, entrypoint, mode})),
      [{rule: 'FalseCJS', entrypoint: '*', mode: '*'}]
    );
  });

  it('reports a package with no types as a single NoTypes finding', () => {
    const findings = attwFindings({packageName: 'pkg', packageVersion: '1.0.0', types: false});

    assert.deepEqual(
      findings.map(({rule}) => rule),
      ['NoTypes']
    );
  });
});

describe('publintFindings', () => {
  it('keeps every message, suggestions included', () => {
    const findings = publintFindings(
      [{code: 'USE_LICENSE', type: 'suggestion', path: ['name'], args: {}}],
      {format: () => 'add a license', formatPath: (path) => `pkg.${path.join('.')}`}
    );

    assert.deepEqual(findings, [
      {
        tool: 'publint',
        rule: 'USE_LICENSE',
        level: 'suggestion',
        path: 'pkg.name',
        message: 'add a license',
      },
    ]);
  });
});

describe('applyIgnores', () => {
  const finding = (overrides) => ({
    tool: 'attw',
    rule: 'FalseCJS',
    entrypoint: '.',
    mode: 'node16-esm',
    ...overrides,
  });

  it('fails a finding that no ignore matches', () => {
    const {failures} = applyIgnores([finding()], {shared: [], scoped: []});

    assert.equal(failures.length, 1);
  });

  it('ignores a finding only when every field the ignore sets matches', () => {
    const scoped = [{tool: 'attw', rule: 'FalseCJS', mode: 'node16-cjs', reason: 'r'}];

    const {failures, ignored} = applyIgnores([finding(), finding({mode: 'node16-cjs'})], {
      shared: [],
      scoped,
    });

    assert.deepEqual(failures, [finding()]);
    assert.equal(ignored.length, 1);
  });

  it('matches every value but one when a field is set to {not: value}', () => {
    const scoped = [{tool: 'attw', mode: 'node10', entrypoint: {not: '.'}, reason: 'r'}];

    const {failures, ignored} = applyIgnores(
      [finding({mode: 'node10', entrypoint: './sub'}), finding({mode: 'node10', entrypoint: '.'})],
      {shared: [], scoped}
    );

    assert.deepEqual(failures, [finding({mode: 'node10', entrypoint: '.'})]);
    assert.equal(ignored.length, 1);
  });

  it('does not let an ignore for one tool cover the other', () => {
    const scoped = [{tool: 'publint', rule: 'FalseCJS', reason: 'r'}];

    const {failures} = applyIgnores([finding()], {shared: [], scoped});

    assert.equal(failures.length, 1);
  });

  it('reports a package-scoped ignore that matches nothing as unused', () => {
    const stale = {tool: 'attw', rule: 'NoResolution', reason: 'r'};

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

  it('rejects an ignore without a reason or one that names no rule, mode, entry point or path', () => {
    const errors = validateIgnores({
      pkg: [
        {tool: 'attw', rule: 'FalseCJS'},
        {tool: 'attw', rule: 'FalseCJS', reason: '  '},
        {tool: 'publint', reason: 'r'},
      ],
    });

    assert.equal(errors.length, 3);
  });
});
