/**
 * Checks a packed package against docs/adr/0009-v4-package-file-names-and-entry-fields.md.
 * Rule names follow the ADR's numbered rules. What `exports` maps is left to Are The Types Wrong,
 * which resolves every entry point in every mode; rule 5's explicit `types` condition is left to
 * review, since a `.d.ts` next to its `.js` resolves without one.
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
    'Rule 5: a package declares its entry points in `exports`; only a package with `bin` and no `main` or `types` may omit it.',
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

  const commandOnly = pkg.bin !== undefined && pkg.main === undefined && pkg.types === undefined;
  if (pkg.exports === undefined && !commandOnly) {
    report('missing-exports', 'exports');
  }
  return findings;
}
