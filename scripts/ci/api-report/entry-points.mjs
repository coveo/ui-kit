const DECLARATION_FILE = /\.d\.[cm]?ts$/;

/**
 * Lists the entry points of a published `package.json` whose `exports` resolve to a declaration
 * file. Wildcard subpaths (assets, themes, raw `dist/*` access) and `./package.json` are skipped:
 * they expose files, not a typed module API.
 *
 * @param {{exports?: unknown}} packageJson
 * @returns {{subpath: string, types: string}[]}
 */
export function typedEntryPoints(packageJson) {
  return Object.entries(exportedSubpaths(packageJson))
    .filter(([subpath]) => !subpath.includes('*') && subpath !== './package.json')
    .map(([subpath, target]) => ({subpath, types: findTypes(target)}))
    .filter(({types}) => types !== undefined);
}

/**
 * Maps every subpath of `exports`, sorted, to the report of its entry point, or to `null` when it
 * has no declaration file (wildcards, assets, `./package.json`). Committed as
 * `api-report/entry-points.json`, it makes renaming or removing any subpath a reviewable diff,
 * even when two subpaths share the same declarations and so the same report content.
 *
 * @param {{name: string, exports?: unknown}} packageJson
 * @returns {Record<string, string | null>}
 */
export function entryPointManifest(packageJson) {
  const reports = new Map(
    typedEntryPoints(packageJson).map(({subpath}) => [
      subpath,
      reportFileName(packageJson.name, subpath),
    ])
  );
  return Object.fromEntries(
    Object.keys(exportedSubpaths(packageJson))
      .sort()
      .map((subpath) => [subpath, reports.get(subpath) ?? null])
  );
}

/**
 * Serializes a manifest the way `api-report/entry-points.json` stores it.
 *
 * @param {Record<string, string | null>} manifest
 */
export function serializeManifest(manifest) {
  return `${JSON.stringify(manifest, null, 2)}\n`;
}

/**
 * Tells whether the committed `entry-points.json` text matches a manifest. Line endings are
 * normalized first, since Git can check the file out with CRLF on Windows.
 *
 * @param {string | undefined} committed
 * @param {Record<string, string | null>} manifest
 */
export function isManifestUpToDate(committed, manifest) {
  return committed?.replaceAll('\r\n', '\n') === serializeManifest(manifest);
}

/**
 * Lists report file names that more than one subpath maps to, such as `./a/b` and `./a-b`.
 *
 * @param {Record<string, string | null>} manifest
 * @returns {string[]}
 */
export function duplicateReportFileNames(manifest) {
  const names = Object.values(manifest).filter((name) => name !== null);
  return [...new Set(names.filter((name, index) => names.indexOf(name) !== index))];
}

/**
 * Names the report of an entry point: `<unscoped name>.api.md` for the root entry and
 * `<unscoped name>-<subpath>.api.md` for the others, with `/` in the subpath replaced by `-`.
 *
 * @param {string} packageName
 * @param {string} subpath
 */
export function reportFileName(packageName, subpath) {
  const unscoped = packageName.replace(/^@[^/]+\//, '');
  const suffix = subpath === '.' ? '' : `-${subpath.replace(/^\.\//, '').replaceAll('/', '-')}`;
  return `${unscoped}${suffix}.api.md`;
}

function exportedSubpaths({exports}) {
  if (exports === undefined || exports === null) {
    return {};
  }
  return typeof exports === 'string' ||
    Array.isArray(exports) ||
    !Object.keys(exports).some((key) => key.startsWith('.'))
    ? {'.': exports}
    : exports;
}

function findTypes(target) {
  if (typeof target === 'string') {
    return DECLARATION_FILE.test(target) ? target : undefined;
  }
  if (Array.isArray(target)) {
    return target.map(findTypes).find((types) => types !== undefined);
  }
  if (target && typeof target === 'object') {
    if (typeof target.types === 'string') {
      return target.types;
    }
    return Object.values(target)
      .map(findTypes)
      .find((types) => types !== undefined);
  }
  return undefined;
}
