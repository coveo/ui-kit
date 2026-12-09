/**
 * Findings that `check-package.mjs` accepts, each with the reason it is not fixed.
 *
 * Keys are package names; `*` applies to every package. An ignore matches a finding when every
 * field it sets (`tool`, `rule`, `mode`, `entrypoint`, `path`) equals the finding's. For
 * `convention` findings, `path` is the file or `package.json` field the finding is about. A
 * package-scoped ignore that no longer matches anything fails the check, so remove it with the fix.
 * attw rules are the problem kinds `@arethetypeswrong/core` reports (`FalseCJS`, `NoResolution`, ...),
 * and publint rules are its message codes.
 *
 * @type {Record<string, import('./findings.mjs').Ignore[]>}
 */
export const ignores = {
  '*': [
    {
      tool: 'attw',
      rule: 'CJSResolvesToESM',
      mode: 'node16-cjs',
      reason:
        'v4 packages ship ES modules only (docs/adr/0009-v4-package-file-names-and-entry-fields.md). A CommonJS file loads them with import(), or with require() on Node.js 24.',
    },
    {
      tool: 'attw',
      mode: 'node10',
      entrypoint: {not: '.'},
      reason:
        'node10 resolution ignores the `exports` field, which is the only way v4 packages declare subpaths, and TypeScript 6 deprecates it. The v3 to v4 upgrade guide asks for `node16`, `nodenext` or `bundler`. The root entry stays checked: node10 resolves it through `main` and `types`, the fallbacks ADR 0009 keeps for tools that ignore `exports`.',
    },
  ],
  '@coveo/headless-ssr': [
    {
      tool: 'attw',
      rule: 'NoResolution',
      mode: 'node10',
      entrypoint: '.',
      reason:
        'A new v4 package with no `main` or `types` fallback, which ADR 0009 makes optional: it has no users on tools that ignore `exports`.',
    },
  ],
  '@coveo/atomic-angular': [
    {
      tool: 'convention',
      rule: 'mjs-file',
      path: 'fesm2022/coveo-atomic-angular.mjs',
      reason:
        'The Angular Package Format, which ng-packagr writes and the Angular CLI expects, names its bundles `.mjs` (ADR 0009, "Packages that follow their platform\'s format").',
    },
    {
      tool: 'convention',
      rule: 'legacy-entry-field',
      path: 'module',
      reason:
        'The Angular Package Format, which ng-packagr writes, declares a `module` field (ADR 0009, "Packages that follow their platform\'s format").',
    },
  ],
  'coveo.analytics': [
    {
      tool: 'convention',
      rule: 'cjs-file',
      path: 'dist/coveoua.cjs',
      reason: 'UMD script that sets the `coveoua` global (ADR 0009, rule 4).',
    },
    {
      tool: 'convention',
      rule: 'cjs-file',
      path: 'dist/coveoua.debug.cjs',
      reason: 'UMD script that sets the `coveoua` global (ADR 0009, rule 4).',
    },
    {
      tool: 'attw',
      entrypoint: './dist/coveoua.js',
      reason:
        'UMD script that sets the `coveoua` global, loaded with a <script> tag, not imported.',
    },
    {
      tool: 'attw',
      entrypoint: './dist/coveoua.debug.js',
      reason:
        'UMD script that sets the `coveoua` global, loaded with a <script> tag, not imported.',
    },
    {
      tool: 'attw',
      entrypoint: './dist/coveoua.browser.js',
      reason:
        'Browser script that sets the `coveoua` global when imported for its side effect; it has no exports to type.',
    },
    {
      tool: 'attw',
      rule: 'FalseCJS',
      reason:
        'Temporary: `dist/definitions/package.json` marks the declarations as CommonJS because they use extensionless relative imports. Remove once the declarations are emitted as ES modules.',
    },
    {
      tool: 'publint',
      rule: 'EXPORTS_TYPES_INVALID_FORMAT',
      reason: 'Temporary: same cause as the FalseCJS ignore above.',
    },
  ],
};
