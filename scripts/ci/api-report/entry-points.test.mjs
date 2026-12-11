import assert from 'node:assert/strict';
import {describe, it} from 'node:test';
import {
  duplicateReportFileNames,
  entryPointManifest,
  isManifestUpToDate,
  reportFileName,
  serializeManifest,
  typedEntryPoints,
} from './entry-points.mjs';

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

describe('entryPointManifest', () => {
  const packageJson = {
    name: '@coveo/shopify',
    exports: {
      '.': {types: './dist/headless/index.d.ts', default: './dist/headless/index.js'},
      './headless': {types: './dist/headless/index.d.ts', default: './dist/headless/index.js'},
      './themes/*': './dist/themes/*',
      './package.json': './package.json',
    },
  };

  it('maps every subpath, sorted, to its report or null', () => {
    assert.deepEqual(entryPointManifest(packageJson), {
      '.': 'shopify.api.md',
      './headless': 'shopify-headless.api.md',
      './package.json': null,
      './themes/*': null,
    });
  });

  it('changes when a subpath is renamed, even if its declarations are identical', () => {
    const {'./headless': headless, ...rest} = packageJson.exports;
    const renamed = {...packageJson, exports: {...rest, './storefront': headless}};
    assert.notDeepEqual(entryPointManifest(renamed), entryPointManifest(packageJson));
  });

  it('changes when an untyped subpath is removed', () => {
    const {'./themes/*': _themes, ...rest} = packageJson.exports;
    assert.notDeepEqual(
      entryPointManifest({...packageJson, exports: rest}),
      entryPointManifest(packageJson)
    );
  });
});

describe('duplicateReportFileNames', () => {
  it('finds subpaths whose report names collide', () => {
    const manifest = entryPointManifest({
      name: '@coveo/x',
      exports: {'./a/b': {types: './ab.d.ts'}, './a-b': {types: './a-b.d.ts'}},
    });
    assert.deepEqual(duplicateReportFileNames(manifest), ['x-a-b.api.md']);
  });

  it('ignores untyped subpaths', () => {
    assert.deepEqual(duplicateReportFileNames({'./a/*': null, './b/*': null}), []);
  });
});

describe('isManifestUpToDate', () => {
  const manifest = {'.': 'x.api.md', './themes/*': null};

  it('accepts the serialized manifest', () => {
    assert.equal(isManifestUpToDate(serializeManifest(manifest), manifest), true);
  });

  it('accepts a CRLF checkout of the same manifest', () => {
    const crlf = serializeManifest(manifest).replaceAll('\n', '\r\n');
    assert.equal(isManifestUpToDate(crlf, manifest), true);
  });

  it('rejects a missing or different manifest', () => {
    assert.equal(isManifestUpToDate(undefined, manifest), false);
    assert.equal(isManifestUpToDate(serializeManifest({'.': 'x.api.md'}), manifest), false);
  });
});
