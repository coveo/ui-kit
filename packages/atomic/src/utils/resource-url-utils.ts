const cdnOrigins = [
  'https://staticdev.cloud.coveo.com',
  'https://staticstg.cloud.coveo.com',
  'https://static.cloud.coveo.com',
];

/**
 * The Atomic bundles of the local CDN that `pnpm web:cdn` serves. Dev servers of apps often run on
 * the same port, so modules that such a server loads from `node_modules` don't count.
 */
const localCdnPath = 'http://localhost:3000/atomic/';

/**
 * The Atomic React CDN bundles include this code, but in a folder without `assets` and `lang`, so
 * their components keep loading these next to the page.
 */
const atomicReactCdnPath = '/atomic-react/';

/**
 * The URL of this module, or `undefined` when a bundler leaves none: esbuild replaces
 * `import.meta` with `{}` in the CommonJS bundles it builds.
 */
function getModuleUrl() {
  try {
    return new URL(import.meta.url);
  } catch {
    return undefined;
  }
}

function isCoveoCDN() {
  const moduleUrl = getModuleUrl();
  return (
    moduleUrl !== undefined &&
    (cdnOrigins.includes(moduleUrl.origin) || moduleUrl.href.startsWith(localCdnPath)) &&
    !moduleUrl.pathname.startsWith(atomicReactCdnPath)
  );
}

/**
 * Bundlers such as Turbopack take `new URL('./', import.meta.url)` for an asset to bundle, even
 * through a variable, and fail to resolve `./`. The npm build drops comments, so a `webpackIgnore`
 * comment wouldn't reach them. A `URL` object as the base hides the pattern from them.
 */
function getCoveoCdnResourceUrl() {
  return new URL('./', new URL(import.meta.url)).href;
}

export const getResourceUrl = () => (isCoveoCDN() ? getCoveoCdnResourceUrl() : undefined);
