import assert from 'node:assert/strict';
import {mkdirSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {after, before, describe, it} from 'node:test';
import {checkLinks, checkReadmeContent, parseReadme} from './check-readmes.mjs';

const publicReadme = (extra = '') => `# @coveo/example

An example.

## Install

\`\`\`sh
npm install @coveo/example
\`\`\`

## Usage

${extra}

## Documentation

- [Docs](https://docs.coveo.com/)

## Contributing

See the [contributing guide](https://github.com/coveo/ui-kit/blob/main/CONTRIBUTING.md).

## License

Apache-2.0
`;

const privateReadme = (extra = '') => `# @coveo/example

An example.

> Private package: not published to npm.

## Usage

${extra}

## Contributing

See the [contributing guide](./CONTRIBUTING.md).
`;

describe('parseReadme', () => {
  it('reads inline links, images and reference definitions', () => {
    const {links} = parseReadme(
      ['[a](./a.md) ![b](./b.png) [c][ref] [d](<./d e.md>)', '', '[ref]: ./c.md "Title"'].join('\n')
    );
    assert.deepEqual(links.sort(), ['./a.md', './b.png', './c.md', './d e.md']);
  });

  it('reads links that have single-quoted or parenthesized titles', () => {
    const {links} = parseReadme("[a](./a.md 'Title') [b](./b.md (Title))");
    assert.deepEqual(links, ['./a.md', './b.md']);
  });

  it('ignores links, headings and notes inside code blocks and HTML comments', () => {
    const parsed = parseReadme(
      [
        '```md',
        '# Not a title',
        '[a](./a.md)',
        '```',
        '',
        '<!--',
        '## Not a section',
        '[b](./b.md)',
        '-->',
      ].join('\n')
    );
    assert.deepEqual(parsed, {titles: [], headings: [], links: [], hasPrivateNote: false});
  });
});

describe('checkLinks', () => {
  let dir;
  const readmePath = () => join(dir, 'README.md');

  before(() => {
    dir = mkdtempSync(join(tmpdir(), 'check-readmes-'));
    mkdirSync(join(dir, 'docs'));
    writeFileSync(join(dir, 'CONTRIBUTING.md'), '');
    writeFileSync(join(dir, 'docs', 'guide.md'), '');
  });

  after(() => {
    rmSync(dir, {recursive: true, force: true});
  });

  const check = (links, kind = 'private') => {
    const errors = [];
    checkLinks(links, readmePath(), kind, errors);
    return errors;
  };

  it('strips query strings and fragments before resolving a relative path', () => {
    assert.deepEqual(check(['./CONTRIBUTING.md?plain=1', './docs/guide.md#usage', '#install']), []);
  });

  it('resolves percent-encoded paths, and keeps a literal percent sign as is', () => {
    writeFileSync(join(dir, '100% guide.md'), '');
    assert.deepEqual(check(['./100%25%20guide.md', './100% guide.md']), []);
    assert.deepEqual(check(['./50%.md']), ['broken relative link "./50%.md"']);
  });

  it('reports a missing relative target, whatever its query or fragment', () => {
    assert.deepEqual(check(['./missing.md?plain=1#top']), [
      'broken relative link "./missing.md?plain=1#top"',
    ]);
  });

  it('rejects relative links in published READMEs', () => {
    assert.equal(check(['./CONTRIBUTING.md'], 'public').length, 1);
    assert.deepEqual(check(['https://docs.coveo.com/', 'mailto:a@b.c'], 'public'), []);
  });
});

describe('checkReadmeContent', () => {
  const options = (kind) => ({
    name: '@coveo/example',
    kind,
    readmePath: join(tmpdir(), 'no-such-dir', 'README.md'),
  });

  it('accepts READMEs that follow the templates', () => {
    assert.deepEqual(checkReadmeContent(publicReadme(), options('public')), []);
    assert.deepEqual(
      checkReadmeContent(
        privateReadme().replace('./CONTRIBUTING.md', 'https://example.com/'),
        options('private')
      ),
      []
    );
  });

  it('checks reference-style links too', () => {
    assert.deepEqual(
      checkReadmeContent(publicReadme('[Guide][g]\n\n[g]: ./guide.md'), options('public')),
      [
        'relative link "./guide.md": use an absolute https:// link, npm doesn\'t resolve relative links',
      ]
    );
    assert.deepEqual(
      checkReadmeContent(
        privateReadme().replace('./CONTRIBUTING.md', 'https://example.com/') +
          '\n[x][m]\n\n[m]: ./missing.md\n',
        options('private')
      ),
      ['broken relative link "./missing.md"']
    );
  });

  it('checks links that have titles', () => {
    assert.deepEqual(
      checkReadmeContent(publicReadme("[Guide](./missing.md 'Guide')"), options('public')),
      [
        'relative link "./missing.md": use an absolute https:// link, npm doesn\'t resolve relative links',
      ]
    );
  });

  it('reports missing sections, misplaced optional sections and the missing private note', () => {
    const errors = checkReadmeContent(
      publicReadme().replace('## Install', '## Overview\n\n## Install'),
      options('public')
    );
    assert.deepEqual(errors, [
      'optional section "## Overview" must sit between "## Usage" and "## Documentation"',
    ]);
    assert.match(
      checkReadmeContent(
        privateReadme().replace('> Private package: not published to npm.', ''),
        options('private')
      ).join('\n'),
      /needs the "> Private package: not published to npm\." note/
    );
  });
});
