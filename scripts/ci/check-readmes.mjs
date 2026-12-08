import {existsSync, readdirSync, readFileSync} from 'node:fs';
import {dirname, join, relative, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {Lexer} from 'marked';

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const maxLines = 120;
const privateNote = 'Private package: not published to npm.';

const publicSections = ['Install', 'Usage', 'Documentation', 'Contributing', 'License'];
const privateSections = ['Usage', 'Contributing'];
const optionalSectionsAfter = {public: 'Usage', private: 'Usage'};

// Packages not yet moved to the template. Remove an entry when its README follows it.
const pendingPackages = new Set([
  'packages/atomic',
  'packages/atomic-a11y',
  'packages/atomic-angular',
  'packages/atomic-angular/projects/atomic-angular',
  'packages/atomic-cdn-smoke',
  'packages/atomic-hosted-page',
  'packages/atomic-playground',
  'packages/atomic-react',
  'packages/atomic-theming-e2e',
  'packages/auth',
  'packages/bueno',
  'packages/coveo-analytics',
  'packages/create-atomic',
  'packages/create-atomic-component',
  'packages/create-atomic-component-project',
  'packages/create-atomic-result-component',
  'packages/create-atomic-rollup-plugin',
  'packages/create-atomic-template',
  'packages/create-ui',
  'packages/documentation',
  'packages/headless-react',
  'packages/headless-ssr',
  'packages/mock-converse-api',
  'packages/pkg-new-template',
  'packages/platform-mock-api',
  'packages/quantic',
  'packages/relay',
  'packages/relay-playground',
  'packages/shopify',
  'packages/thermidor',
]);

function findPackageDirs() {
  const packagesDir = join(rootDir, 'packages');
  const dirs = readdirSync(packagesDir, {withFileTypes: true})
    .filter((entry) => entry.isDirectory())
    .map((entry) => join(packagesDir, entry.name))
    .filter((dir) => existsSync(join(dir, 'package.json')));
  dirs.push(join(packagesDir, 'atomic-angular', 'projects', 'atomic-angular'));
  return dirs;
}

function walkTokens(tokens, visit) {
  for (const token of tokens) {
    visit(token);
    if (token.tokens) {
      walkTokens(token.tokens, visit);
    }
    if (token.items) {
      walkTokens(token.items, visit);
    }
    if (token.type === 'table') {
      for (const cell of [...token.header, ...token.rows.flat()]) {
        walkTokens(cell.tokens, visit);
      }
    }
  }
}

export function parseReadme(markdown) {
  const tokens = Lexer.lex(markdown);
  const titles = [];
  const headings = [];
  const links = [];
  let hasPrivateNote = false;
  walkTokens(tokens, (token) => {
    if (token.type === 'heading' && token.depth === 1) {
      titles.push(token.text.trim());
    } else if (token.type === 'heading' && token.depth === 2) {
      headings.push(token.text.trim());
    } else if (token.type === 'link' || token.type === 'image') {
      links.push(token.href);
    } else if (token.type === 'blockquote' && token.text.trim() === privateNote) {
      hasPrivateNote = true;
    }
  });
  for (const {href} of Object.values(tokens.links)) {
    links.push(href);
  }
  return {titles, headings, links: [...new Set(links)], hasPrivateNote};
}

export function checkSections(headings, kind, errors) {
  const required = kind === 'public' ? publicSections : privateSections;
  const anchor = optionalSectionsAfter[kind];
  const next = required[required.indexOf(anchor) + 1];
  const known = headings.filter((heading) => required.includes(heading));
  if (known.join('|') !== required.join('|')) {
    errors.push(
      `needs these "## " sections, in this order: ${required.join(', ')} (found: ${headings.join(', ') || 'none'})`
    );
    return;
  }
  const firstOptionalAllowed = headings.indexOf(anchor) + 1;
  const lastOptionalAllowed = headings.indexOf(next);
  headings.forEach((heading, index) => {
    if (
      !required.includes(heading) &&
      (index < firstOptionalAllowed || index >= lastOptionalAllowed)
    ) {
      errors.push(
        `optional section "## ${heading}" must sit between "## ${anchor}" and "## ${next}"`
      );
    }
  });
}

function decodePath(path) {
  try {
    return decodeURIComponent(path);
  } catch {
    return path;
  }
}

function isExternal(target) {
  return /^[a-z][a-z\d+.-]*:/i.test(target) || target.startsWith('//');
}

export function checkLinks(links, readmePath, kind, errors) {
  for (const target of links) {
    if (target.startsWith('#') || isExternal(target)) {
      continue;
    }
    if (kind === 'public') {
      errors.push(
        `relative link "${target}": use an absolute https:// link, npm doesn't resolve relative links`
      );
      continue;
    }
    const path = target.split(/[?#]/)[0];
    if (path && !existsSync(resolve(dirname(readmePath), decodePath(path)))) {
      errors.push(`broken relative link "${target}"`);
    }
  }
}

export function checkReadmeContent(content, {name, kind, readmePath}) {
  const errors = [];
  const lines = content.trimEnd().split('\n');
  if (content.startsWith('---')) {
    errors.push('remove the front matter');
  }
  if (lines.length > maxLines) {
    errors.push(`has ${lines.length} lines, the limit is ${maxLines}`);
  }
  const {titles, headings, links, hasPrivateNote} = parseReadme(content);
  if (titles.length !== 1 || titles[0] !== name) {
    errors.push(`needs exactly one "# ${name}" title`);
  }
  checkSections(headings, kind, errors);
  if (kind === 'private' && !hasPrivateNote) {
    errors.push(`needs the "> ${privateNote}" note`);
  }
  checkLinks(links, readmePath, kind, errors);
  return errors;
}

function checkReadme(packageDir) {
  const packageJson = JSON.parse(readFileSync(join(packageDir, 'package.json'), 'utf8'));
  const kind = packageJson.private ? 'private' : 'public';
  const readmePath = join(packageDir, 'README.md');
  if (!existsSync(readmePath)) {
    return {errors: ['README.md is missing'], kind};
  }
  const content = readFileSync(readmePath, 'utf8');
  return {errors: checkReadmeContent(content, {name: packageJson.name, kind, readmePath}), kind};
}

function main() {
  let failures = 0;
  for (const packageDir of findPackageDirs()) {
    const name = relative(rootDir, packageDir).split(sep).join('/');
    if (pendingPackages.has(name)) {
      continue;
    }
    const {errors, kind} = checkReadme(packageDir);
    for (const error of errors) {
      failures++;
      console.error(`${name}/README.md (${kind}): ${error}`);
    }
  }
  if (failures > 0) {
    console.error(
      `\n${failures} README problem(s). Follow README.template.md (published packages) or README.internal.template.md (private packages).`
    );
    process.exit(1);
  }
  console.log('All package READMEs follow the template.');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main();
}
