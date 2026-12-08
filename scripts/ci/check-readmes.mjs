import {existsSync, readdirSync, readFileSync} from 'node:fs';
import {dirname, join, relative, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const maxLines = 120;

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

function removeRanges(text, open, close) {
  let result = '';
  let index = 0;
  while (index < text.length) {
    const start = text.indexOf(open, index);
    if (start === -1) {
      return result + text.slice(index);
    }
    result += text.slice(index, start);
    const end = text.indexOf(close, start + open.length);
    if (end === -1) {
      return result;
    }
    index = end + close.length;
  }
  return result;
}

function stripCodeAndComments(markdown) {
  return removeRanges(markdown, '<!--', '-->').replace(/^(```|~~~)[\s\S]*?^\1/gm, '');
}

function checkSections(headings, kind, errors) {
  const required = kind === 'public' ? publicSections : privateSections;
  const anchor = optionalSectionsAfter[kind];
  const known = headings.filter((heading) => required.includes(heading));
  if (known.join('|') !== required.join('|')) {
    errors.push(
      `needs these "## " sections, in this order: ${required.join(', ')} (found: ${headings.join(', ') || 'none'})`
    );
    return;
  }
  const firstOptionalAllowed = headings.indexOf(anchor) + 1;
  const lastOptionalAllowed = headings.indexOf(required[required.indexOf(anchor) + 1]);
  headings.forEach((heading, index) => {
    if (
      !required.includes(heading) &&
      (index < firstOptionalAllowed || index >= lastOptionalAllowed)
    ) {
      errors.push(
        `optional section "## ${heading}" must sit between "## ${anchor}" and "## ${required[required.indexOf(anchor) + 1]}"`
      );
    }
  });
}

function findLinkTargets(body) {
  const inlineLinks = [...body.matchAll(/\]\((<[^>]*>|[^)\s]+)(?:\s+"[^"]*")?\)/g)];
  const referenceDefinitions = [...body.matchAll(/^ {0,3}\[[^\]]+\]:\s*(<[^>]*>|\S+)/gm)];
  return [...inlineLinks, ...referenceDefinitions].map(([, target]) =>
    target.startsWith('<') ? target.slice(1, -1) : target
  );
}

function checkLinks(body, readmePath, kind, errors) {
  for (const target of findLinkTargets(body)) {
    if (/^(https?:|mailto:|#)/.test(target)) {
      continue;
    }
    if (kind === 'public') {
      errors.push(
        `relative link "${target}": use an absolute https:// link, npm doesn't resolve relative links`
      );
      continue;
    }
    const [path] = target.split('#');
    if (!existsSync(resolve(dirname(readmePath), decodeURI(path)))) {
      errors.push(`broken relative link "${target}"`);
    }
  }
}

function checkReadme(packageDir) {
  const packageJson = JSON.parse(readFileSync(join(packageDir, 'package.json'), 'utf8'));
  const kind = packageJson.private ? 'private' : 'public';
  const readmePath = join(packageDir, 'README.md');
  const errors = [];

  if (!existsSync(readmePath)) {
    return {errors: ['README.md is missing'], kind};
  }

  const content = readFileSync(readmePath, 'utf8');
  const body = stripCodeAndComments(content);
  const lines = content.trimEnd().split('\n');

  if (content.startsWith('---')) {
    errors.push('remove the front matter');
  }
  if (lines.length > maxLines) {
    errors.push(`has ${lines.length} lines, the limit is ${maxLines}`);
  }

  const titles = [...body.matchAll(/^# (.+)$/gm)].map((match) => match[1].trim());
  if (titles.length !== 1 || titles[0] !== packageJson.name) {
    errors.push(`needs exactly one "# ${packageJson.name}" title`);
  }

  const headings = [...body.matchAll(/^## (.+)$/gm)].map((match) => match[1].trim());
  checkSections(headings, kind, errors);

  if (kind === 'private' && !body.includes('> Private package: not published to npm.')) {
    errors.push('needs the "> Private package: not published to npm." note');
  }

  checkLinks(body, readmePath, kind, errors);
  return {errors, kind};
}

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
