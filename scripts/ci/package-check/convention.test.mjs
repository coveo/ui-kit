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

  it('requires `exports` from a command-line package that also declares `main`', () => {
    assert.deepEqual(check({type: 'module', main: './index.js', bin: './index.js'}, ['index.js']), [
      'missing-exports exports',
    ]);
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

  it('reports a nested `package.json` that sets more than `type`', () => {
    const files = ['dist/definitions/package.json', 'modules/package.json'];
    const nested = {
      'dist/definitions/package.json': {type: 'commonjs'},
      'modules/package.json': {main: '../dist/modules.js'},
    };

    assert.deepEqual(check(conforming, files, nested), ['stub-package-json modules/package.json']);
  });
});
