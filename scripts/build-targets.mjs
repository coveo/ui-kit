/**
 * The ECMAScript versions that the published output may use. The builds import these values, and
 * `scripts/ci/es-check.mjs` checks the built files against them, so a target is only declared here.
 *
 * Packages compiled by `tsc` or ng-packagr can't import this file: their `tsconfig.json` target must
 * stay at or below {@link npmTarget}, which the check enforces on their output.
 */

/**
 * The newest syntax allowed in any JavaScript file published to npm.
 */
export const npmTarget = 'es2024';

/**
 * The browsers that rslib's syntax targets map to (`ESX_TO_BROWSERSLIST` in @rslib/core@1.0.7, minus
 * its `node` entry), for builds that take a browserslist instead of an ECMAScript version. Re-check
 * these lists when upgrading @rslib/core.
 *
 * @type {Record<string, string[]>}
 */
export const browserslistByTarget = {
  es2024: ['chrome >= 112', 'edge >= 112', 'firefox >= 116', 'safari >= 17', 'ios_saf >= 17'],
};

/**
 * The newest syntax allowed in each CDN bundle, keyed by its `name` in `utils/cdn/cdn-packages.mjs`.
 * Every CDN bundle needs an entry.
 */
export const cdnTargets = {
  atomic: 'es2024',
  'atomic-hosted-page': 'es2022',
  'atomic-react': 'es2024',
  // Storybook's Vite build doesn't take this target: the entry caps what it may ship.
  'atomic-storybook': 'es2024',
  bueno: 'es2024',
  headless: 'es2024',
  relay: 'es2022',
  shopify: 'es2024',
};
