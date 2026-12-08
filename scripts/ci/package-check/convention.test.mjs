import assert from 'node:assert/strict';
import {describe, it} from 'node:test';
import {conventionFindings} from './convention.mjs';

const check = (pkg, files = [], nested = {}) =>
  conventionFindings(pkg, files, (file) => JSON.stringify(nested[file])).map(
    ({rule, path}) => `${rule} ${path}`
  );

const conforming = {
  type: 'module',
  main: './dist/index.js',
  types: './dist/index.d.ts',
  exports: {
    '.': {types: './dist/index.d.ts', default: './dist/index.js'},
    './sub': {types: './dist/sub.d.ts', default: './dist/sub.js'},
  },
};

describe('conventionFindings', () => {
  it('accepts a package that follows every rule', () => {
    assert.deepEqual(check(conforming, ['dist/index.js', 'dist/index.d.ts']), []);
  });

  it('accepts a command-line package with only `bin`', () => {
    assert.deepEqual(check({type: 'module', bin: './dist/index.js'}, ['dist/index.js']), []);
  });

  it('requires `exports` or `bin`', () => {
    assert.deepEqual(check({type: 'module'}, ['index.js']), ['missing-exports exports']);
  });

  it('requires `"type": "module"`', () => {
    assert.deepEqual(check({...conforming, type: 'commonjs'}), ['type-module type']);
  });

  it('reports format suffixes, `.mjs` and `.cjs` files', () => {
    assert.deepEqual(
      check(conforming, ['dist/a.esm.js', 'dist/b.es.js', 'dist/c.mjs', 'dist/d.cjs']),
      [
        'format-suffix dist/a.esm.js',
        'format-suffix dist/b.es.js',
        'mjs-file dist/c.mjs',
        'cjs-file dist/d.cjs',
      ]
    );
  });

  it('reports bundler-specific entry fields', () => {
    assert.deepEqual(
      check({...conforming, module: './dist/index.js', browser: './dist/index.js'}),
      ['legacy-entry-field module', 'legacy-entry-field browser']
    );
  });

  it('reports `main` and `types` declared without `exports`', () => {
    const {exports: _exports, ...withoutExports} = conforming;

    assert.deepEqual(check(withoutExports), [
      'missing-exports exports',
      'entry-outside-exports main',
      'entry-outside-exports types',
    ]);
  });

  it('reports fallbacks that differ from `exports["."]`', () => {
    assert.deepEqual(check({...conforming, main: './dist/other.js', types: './dist/other.d.ts'}), [
      'fallback-mismatch main',
      'fallback-mismatch types',
    ]);
  });

  it('reports a `main` fallback without the matching `types` fallback', () => {
    const {types: _types, ...withoutTypes} = conforming;

    assert.deepEqual(check(withoutTypes), ['fallback-mismatch types']);
  });

  it('reports an `exports` entry without `types` when its file has a sibling declaration', () => {
    const pkg = {
      ...conforming,
      exports: {
        ...conforming.exports,
        './typed': './dist/typed.js',
        './conditions': {default: './dist/conditions.js'},
        './untyped': './dist/untyped.js',
        './assets/*': './dist/assets/*',
      },
    };
    const files = [
      'dist/typed.js',
      'dist/typed.d.ts',
      'dist/conditions.js',
      'dist/conditions.d.ts',
      'dist/untyped.js',
    ];

    assert.deepEqual(check(pkg, files), [
      'missing-types-condition exports["./typed"]',
      'missing-types-condition exports["./conditions"]',
    ]);
  });

  it('reads `exports` given as root conditions or as a string', () => {
    assert.deepEqual(
      check({
        type: 'module',
        main: './dist/index.js',
        types: './dist/index.d.ts',
        exports: {types: './dist/index.d.ts', default: './dist/index.js'},
      }),
      []
    );
    assert.deepEqual(check({type: 'module', main: './index.js', exports: './index.js'}), []);
  });

  it('reports a nested `package.json` that sets more than `type`', () => {
    const files = ['dist/definitions/package.json', 'modules/package.json'];
    const nested = {
      'dist/definitions/package.json': {type: 'commonjs'},
      'modules/package.json': {main: '../dist/modules.js'},
    };

    assert.deepEqual(check(conforming, files, nested), ['stub-package-json modules/package.json']);
  });
});
