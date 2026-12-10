import assert from 'node:assert/strict';
import {describe, it} from 'node:test';
import {reportFileName, typedEntryPoints} from './entry-points.mjs';

describe('typedEntryPoints', () => {
  it('lists every subpath with a types condition', () => {
    assert.deepEqual(
      typedEntryPoints({
        exports: {
          '.': {types: './dist/index.d.ts', default: './dist/index.js'},
          './commerce': {types: './dist/commerce.d.ts', default: './dist/commerce.js'},
        },
      }),
      [
        {subpath: '.', types: './dist/index.d.ts'},
        {subpath: './commerce', types: './dist/commerce.d.ts'},
      ]
    );
  });

  it('finds types nested under other conditions', () => {
    assert.deepEqual(
      typedEntryPoints({
        exports: {'.': {import: {types: './dist/index.d.ts', default: './dist/index.js'}}},
      }),
      [{subpath: '.', types: './dist/index.d.ts'}]
    );
  });

  it('treats top-level conditions as the root entry point', () => {
    assert.deepEqual(
      typedEntryPoints({exports: {types: './lib/relay.d.ts', default: './lib/relay.js'}}),
      [{subpath: '.', types: './lib/relay.d.ts'}]
    );
  });

  it('skips wildcards, package.json and entries without declarations', () => {
    assert.deepEqual(
      typedEntryPoints({
        exports: {
          './themes/*': './dist/themes/*',
          './package.json': './package.json',
          './dist/bundle.js': {default: './dist/bundle.js'},
          './custom-elements-manifest': './custom-elements.json',
        },
      }),
      []
    );
  });

  it('returns nothing without exports', () => {
    assert.deepEqual(typedEntryPoints({bin: './cli.js'}), []);
  });
});

describe('reportFileName', () => {
  it('names the root report after the unscoped package name', () => {
    assert.equal(reportFileName('@coveo/headless', '.'), 'headless.api.md');
    assert.equal(reportFileName('coveo.analytics', '.'), 'coveo.analytics.api.md');
  });

  it('appends the subpath, with slashes replaced', () => {
    assert.equal(
      reportFileName('@coveo/headless-ssr', './react/commerce'),
      'headless-ssr-react-commerce.api.md'
    );
  });
});
