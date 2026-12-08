/**
 * Checks a packed package against docs/adr/0009-v4-package-file-names-and-entry-fields.md.
 * Rule names follow the ADR's numbered rules.
 */
export const CONVENTION_RULES = {
  'type-module': 'Rule 1: the package declares `"type": "module"`.',
  'format-suffix':
    'Rule 2: ES modules are `.js`, without a format suffix such as `.esm.js` or `.es.js`.',
  'mjs-file':
    'Rule 3: no `.mjs` files; in a `"type": "module"` package `.js` already means ES module.',
  'cjs-file':
    'Rule 4: `.cjs` only for a file meant to be CommonJS or UMD; record it as an ignore with its reason.',
  'missing-exports':
    'Rule 5: a package declares its entry points in `exports`, or only `bin` if customers run it as a command.',
  'entry-outside-exports':
    'Rule 5: entry points are declared through `exports`; `main` and `types` without `exports` leave the package without one.',
  'fallback-mismatch':
    'Rule 5: `main` and the top-level `types` are fallbacks that point to the same files as `exports["."]`, and come together.',
  'missing-types-condition':
    'Rule 5: every `exports` entry whose file has a sibling `.d.ts` declares it in a `types` condition.',
  'legacy-entry-field':
    'Rule 6: no `module`, top-level `browser` or other bundler-specific entry field; bundlers read `exports`.',
  'stub-package-json':
    'Rule 7: no stub `package.json` folders for subpaths; a nested `package.json` may only set `type`.',
};

const LEGACY_ENTRY_FIELDS = [
  'module',
  'browser',
  'es2015',
  'esnext',
  'jsnext:main',
  'jsnext',
  'umd:main',
];

/**
 * @param {Record<string, any>} pkg the packed package.json
 * @param {string[]} files paths in the tarball, relative to the package root
 * @param {(path: string) => string} readFile
 */
export function conventionFindings(pkg, files, readFile) {
  const findings = [];
  const report = (rule, path) =>
    findings.push({tool: 'convention', rule, path, message: CONVENTION_RULES[rule]});

  if (pkg.type !== 'module') {
    report('type-module', 'type');
  }
  for (const file of files) {
    if (/\.(esm|es)\.js$/.test(file)) {
      report('format-suffix', file);
    }
    if (file.endsWith('.mjs')) {
      report('mjs-file', file);
    }
    if (file.endsWith('.cjs')) {
      report('cjs-file', file);
    }
    if (file !== 'package.json' && file.endsWith('/package.json')) {
      const nested = JSON.parse(readFile(file));
      if (Object.keys(nested).some((key) => key !== 'type')) {
        report('stub-package-json', file);
      }
    }
  }
  for (const field of LEGACY_ENTRY_FIELDS) {
    if (pkg[field] !== undefined) {
      report('legacy-entry-field', field);
    }
  }

  if (pkg.exports === undefined) {
    if (pkg.bin === undefined) {
      report('missing-exports', 'exports');
    }
    for (const field of ['main', 'types']) {
      if (pkg[field] !== undefined) {
        report('entry-outside-exports', field);
      }
    }
  } else {
    const published = new Set(files);
    for (const [subpath, entry] of subpathEntries(pkg.exports)) {
      if (subpath.includes('*')) {
        continue;
      }
      const target = typeof entry === 'string' ? entry : (entry?.default ?? entry?.import);
      const hasTypes = typeof entry === 'object' && entry?.types !== undefined;
      if (
        !hasTypes &&
        typeof target === 'string' &&
        target.endsWith('.js') &&
        published.has(normalize(target).replace(/\.js$/, '.d.ts'))
      ) {
        report('missing-types-condition', `exports["${subpath}"]`);
      }
    }
    const root = rootEntry(pkg.exports);
    const rootDefault = typeof root === 'string' ? root : (root?.default ?? root?.import);
    const rootTypes = typeof root === 'object' ? root?.types : undefined;
    if (pkg.main !== undefined && normalize(pkg.main) !== normalize(rootDefault)) {
      report('fallback-mismatch', 'main');
    }
    if (pkg.types !== undefined && normalize(pkg.types) !== normalize(rootTypes)) {
      report('fallback-mismatch', 'types');
    }
    if (pkg.main !== undefined && pkg.types === undefined && rootTypes !== undefined) {
      report('fallback-mismatch', 'types');
    }
  }
  return findings;
}

function subpathEntries(exports) {
  if (typeof exports === 'string' || !Object.keys(exports).some((key) => key.startsWith('.'))) {
    return [['.', exports]];
  }
  return Object.entries(exports);
}

function rootEntry(exports) {
  return Object.fromEntries(subpathEntries(exports))['.'];
}

function normalize(path) {
  return typeof path === 'string' ? path.replace(/^\.\//, '') : path;
}
