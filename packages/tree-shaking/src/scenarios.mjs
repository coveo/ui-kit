import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const packagesDir = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

/**
 * @typedef {{test(path: string): boolean}} ModuleMatcher A regular expression, or a matcher that
 * compares paths without building a regular expression from them.
 */

/**
 * @typedef Scenario
 * @property {string} name Formatted as `<package> - <entry point and import>`.
 * @property {string} [code] The entry a customer would write: a minimal import of one entry point.
 * @property {string} [builtFile] A file that pages load by URL, such as a CDN bundle, to check as
 * built instead of bundling `code`.
 * @property {number} limitKB The largest gzipped size of the initial load, in kB.
 * @property {ModuleMatcher[]} [mustNotInclude] Modules that tree-shaking must drop, matched against
 * paths relative to the repository root (`node_modules/<package>/…` for dependencies).
 * @property {ModuleMatcher[]} [mustInclude] Modules whose side effects the bundle must keep, such as
 * a custom element registration or a stylesheet.
 * @property {RegExp[]} [mustContain] Code the bundle must contain, for a module that keeps its
 * path but can lose its content, such as a CDN bundle built from the package's own sources.
 * @property {string[]} [external] Packages left out of the bundle: peer dependencies, and
 * `@coveo/headless` wherever the scenario measures another package on its own.
 * @property {Record<string, string>} [alias]
 * @property {string} [pending] Why the scenario reports its result without failing.
 */

/**
 * Matches one exact path, relative to the repository root.
 *
 * @param {string} expected
 * @returns {ModuleMatcher}
 */
const exactPath = (expected) => ({
  test: (path) => path === expected,
  toString: () => expected,
});

/**
 * Matches the module of an Atomic component, in whichever folder of `components` it lives.
 *
 * @param {string} tag
 * @returns {ModuleMatcher}
 */
const atomicComponent = (tag) => ({
  test: (path) => {
    const segments = path.split('/');
    return (
      segments.length === 8 &&
      segments.slice(0, 5).join('/') === 'packages/atomic/dist/esm/components' &&
      segments[6] === tag &&
      segments[7] === `${tag}.js`
    );
  },
  toString: () => `packages/atomic/dist/esm/components/*/${tag}/${tag}.js`,
});

/**
 * Imports one built module of Atomic for its side effects only, so that the bundle keeps it
 * through the `sideEffects` field of `package.json` and nothing else: no export is used.
 *
 * @param {string} builtPath The module's path in the package, such as `dist/esm/utils/date-utils.js`.
 * @param {string} effect What the module does when it loads.
 * @param {number} limitKB
 * @returns {Scenario}
 */
const atomicSideEffectModule = (builtPath, effect, limitKB) => ({
  name: `@coveo/atomic - ${builtPath}, bare import (${effect})`,
  code: "import 'atomic-side-effect-module';",
  alias: {'atomic-side-effect-module': resolve(packagesDir, 'atomic', builtPath)},
  external: ['@coveo/headless'],
  limitKB,
  mustInclude: [exactPath(`packages/atomic/${builtPath}`)],
});

/** @type {Scenario[]} */
export const scenarios = [
  {
    name: '@coveo/atomic - main, initializeBindings',
    code: "export {initializeBindings} from '@coveo/atomic';",
    external: ['@coveo/headless'],
    limitKB: 0.7,
    mustNotInclude: [/^packages\/atomic\/dist\/esm\/components\//],
  },
  {
    name: '@coveo/atomic - loader, defineCustomElements',
    code: "export {defineCustomElements} from '@coveo/atomic/loader';",
    external: ['@coveo/headless'],
    limitKB: 6.3,
    mustNotInclude: [/\/atomic-[a-z0-9-]+\/atomic-[a-z0-9-]+\.js$/],
  },
  {
    name: '@coveo/atomic - components, AtomicFacet',
    code: "export {AtomicFacet} from '@coveo/atomic/components';",
    external: ['@coveo/headless'],
    limitKB: 50,
    mustInclude: [atomicComponent('atomic-facet'), atomicComponent('atomic-icon')],
    mustNotInclude: [
      /^packages\/atomic\/dist\/esm\/components\/(commerce|insight|ipx|recommendations)\//,
      atomicComponent('atomic-search-box'),
      atomicComponent('atomic-result-list'),
    ],
  },
  {
    name: '@coveo/atomic - components/atomic-facet, bare import',
    code: "import '@coveo/atomic/components/atomic-facet';",
    external: ['@coveo/headless'],
    limitKB: 51,
    mustInclude: [atomicComponent('atomic-facet'), atomicComponent('atomic-icon')],
    mustNotInclude: [
      /^packages\/atomic\/dist\/esm\/components\/(commerce|insight|ipx|recommendations)\//,
      atomicComponent('atomic-search-box'),
      atomicComponent('atomic-result-list'),
    ],
  },
  atomicSideEffectModule(
    'dist/esm/components/common/context/bindings-context.js',
    'attaches the context root to the page',
    0.6
  ),
  atomicSideEffectModule('dist/esm/utils/date-utils.js', 'extends Day.js', 5.4),
  {
    name: '@coveo/atomic - themes/coveo.css',
    code: "import '@coveo/atomic/themes/coveo.css';",
    limitKB: 0.7,
    mustInclude: [/^packages\/atomic\/dist\/themes\/coveo\.css$/],
  },
  {
    name: '@coveo/atomic-react - main, AtomicFacet',
    code: "export {AtomicFacet} from '@coveo/atomic-react';",
    external: ['@coveo/headless', 'react', 'react-dom'],
    limitKB: 51,
    mustInclude: [atomicComponent('atomic-facet'), atomicComponent('atomic-icon')],
    mustNotInclude: [
      /^packages\/atomic\/dist\/esm\/components\/(commerce|insight|ipx|recommendations)\//,
      atomicComponent('atomic-search-box'),
      atomicComponent('atomic-result-list'),
    ],
  },
  {
    name: '@coveo/atomic-react - commerce, AtomicCommerceFacet',
    code: "export {AtomicCommerceFacet} from '@coveo/atomic-react/commerce';",
    external: ['@coveo/headless', 'react', 'react-dom'],
    limitKB: 47,
    mustInclude: [atomicComponent('atomic-commerce-facet')],
    mustNotInclude: [
      /^packages\/atomic\/dist\/esm\/components\/(search|insight|ipx|recommendations)\//,
      atomicComponent('atomic-commerce-search-box'),
      atomicComponent('atomic-commerce-product-list'),
    ],
  },
  {
    name: '@coveo/atomic-react - recommendation, AtomicRecsList',
    code: "export {AtomicRecsList} from '@coveo/atomic-react/recommendation';",
    external: ['@coveo/headless', 'react', 'react-dom'],
    limitKB: 58.5,
    mustInclude: [atomicComponent('atomic-recs-list')],
    mustNotInclude: [
      /^packages\/atomic\/dist\/esm\/components\/(commerce|insight|ipx)\//,
      atomicComponent('atomic-search-box'),
    ],
  },
  {
    name: '@coveo/atomic-angular - main, AtomicFacet',
    code: "export {AtomicFacet} from '@coveo/atomic-angular';",
    alias: {
      '@coveo/atomic-angular': resolve(packagesDir, 'atomic-angular/projects/atomic-angular/dist'),
    },
    external: ['@coveo/headless', '@angular/core', '@angular/common', 'rxjs', 'tslib'],
    limitKB: 385,
    mustInclude: [atomicComponent('atomic-facet')],
    mustNotInclude: [
      /^packages\/atomic\/dist\/esm\/components\/(commerce|insight|ipx|recommendations)\//,
    ],
    pending:
      'Vite keeps the `__decorate` calls of every Angular component, which only the Angular CLI optimizer removes, so this bundler cannot measure Atomic Angular.',
  },
  {
    name: '@coveo/atomic-hosted-page - main, AtomicHostedUI',
    code: "export {AtomicHostedUI} from '@coveo/atomic-hosted-page';",
    external: ['@coveo/headless'],
    limitKB: 8,
    mustInclude: [
      /^packages\/atomic-hosted-page\/dist\/components\/atomic-hosted-ui\/atomic-hosted-ui\.js$/,
    ],
  },
  {
    name: '@coveo/atomic-hosted-page - main, bare import',
    code: "import '@coveo/atomic-hosted-page';",
    external: ['@coveo/headless'],
    limitKB: 8,
    mustInclude: [
      /^packages\/atomic-hosted-page\/dist\/components\/atomic-hosted-ui\/atomic-hosted-ui\.js$/,
    ],
  },
  {
    name: '@coveo/atomic-hosted-page - dist/atomic-hosted-page.js, bare import',
    code: "import '@coveo/atomic-hosted-page/dist/atomic-hosted-page.js';",
    external: ['@coveo/headless'],
    limitKB: 9.3,
    mustInclude: [
      /^packages\/atomic-hosted-page\/dist\/autoloader\/index\.js$/,
      /^packages\/atomic-hosted-page\/dist\/components\/atomic-hosted-ui\/atomic-hosted-ui\.js$/,
    ],
  },
  {
    name: '@coveo/atomic-hosted-page - CDN, atomic-hosted-page.esm.js',
    builtFile: resolve(packagesDir, 'atomic-hosted-page/cdn/atomic-hosted-page.esm.js'),
    limitKB: 10.3,
    // The autoloader, which the CDN build bundles from the package's own sources.
    mustContain: [/MutationObserver/],
  },
  {
    name: '@coveo/auth - main, buildSamlClient',
    code: "export {buildSamlClient} from '@coveo/auth';",
    limitKB: 1.05,
  },
  {
    name: '@coveo/bueno - main, Schema',
    code: "export {Schema} from '@coveo/bueno';",
    limitKB: 0.4,
  },
  {
    name: 'coveo.analytics - main, CoveoAnalyticsClient',
    code: "export {CoveoAnalyticsClient} from 'coveo.analytics';",
    limitKB: 23,
  },
  {
    name: 'coveo.analytics - dist/coveoua.browser.js, bare import',
    code: "import 'coveo.analytics/dist/coveoua.browser.js';",
    limitKB: 23,
    mustInclude: [/^packages\/coveo-analytics\/dist\/coveoua\.browser\.js$/],
  },
  {
    name: 'coveo.analytics - history, HistoryStore',
    code: "export {HistoryStore} from 'coveo.analytics/history';",
    limitKB: 1.4,
    mustNotInclude: [/^packages\/coveo-analytics\/dist\/(library|browser)\.js$/],
  },
  {
    name: '@coveo/headless-ssr - main, defineSearchEngine',
    code: "export {defineSearchEngine} from '@coveo/headless-ssr';",
    external: ['@coveo/headless'],
    limitKB: 3,
    mustNotInclude: [/^packages\/headless-ssr\/dist\/(commerce|react)\//],
  },
  {
    name: '@coveo/headless-ssr - commerce, defineCommerceEngine',
    code: "export {defineCommerceEngine} from '@coveo/headless-ssr/commerce';",
    external: ['@coveo/headless'],
    limitKB: 4.75,
    mustNotInclude: [/^packages\/headless-ssr\/dist\/(search|react)\//],
  },
  {
    name: '@coveo/headless-ssr - react, defineSearchEngine',
    code: "export {defineSearchEngine} from '@coveo/headless-ssr/react';",
    external: ['@coveo/headless', 'react', 'react-dom'],
    limitKB: 4.25,
    mustNotInclude: [/^packages\/headless-ssr\/dist\/(commerce|react\/commerce)\//],
  },
  {
    name: '@coveo/headless-ssr - react/commerce, defineCommerceEngine',
    code: "export {defineCommerceEngine} from '@coveo/headless-ssr/react/commerce';",
    external: ['@coveo/headless', 'react', 'react-dom'],
    limitKB: 6,
    mustNotInclude: [/^packages\/headless-ssr\/dist\/(search|react\/search)\//],
  },
  {
    name: '@coveo/relay - main, createRelay',
    code: "export {createRelay} from '@coveo/relay';",
    limitKB: 2.7,
  },
  {
    name: '@coveo/shopify - utilities, init',
    code: "export {init} from '@coveo/shopify/utilities';",
    external: ['@coveo/headless'],
    limitKB: 2.85,
    mustNotInclude: [/^packages\/shopify\/dist\/headless/],
  },
  {
    name: '@coveo/converse - main, createSession',
    code: "export {createSession} from '@coveo/converse';",
    limitKB: 32,
  },
  {
    name: '@coveo/headless - main, buildSearchEngine and buildSearchBox',
    code: "export {buildSearchEngine, buildSearchBox} from '@coveo/headless';",
    limitKB: 151,
    mustNotInclude: [/^packages\/headless\/dist\/esm\/.*commerce/],
  },
  {
    name: '@coveo/headless - commerce, buildCommerceEngine and buildSearch',
    code: "export {buildCommerceEngine, buildSearch} from '@coveo/headless/commerce';",
    limitKB: 171,
    mustNotInclude: [/^packages\/headless\/dist\/esm\/.*insight/],
  },
  {
    name: '@coveo/headless - case-assist, buildCaseAssistEngine and buildCaseInput',
    code: "export {buildCaseAssistEngine, buildCaseInput} from '@coveo/headless/case-assist';",
    limitKB: 150,
    mustNotInclude: [/^packages\/headless\/dist\/esm\/.*(commerce|insight)/],
  },
  {
    name: '@coveo/headless - insight, buildInsightEngine and buildSearchBox',
    code: "export {buildInsightEngine, buildSearchBox} from '@coveo/headless/insight';",
    limitKB: 155,
    mustNotInclude: [/^packages\/headless\/dist\/esm\/.*commerce/],
  },
  {
    name: '@coveo/headless - recommendation, buildRecommendationEngine and buildRecommendationList',
    code: "export {buildRecommendationEngine, buildRecommendationList} from '@coveo/headless/recommendation';",
    limitKB: 151,
    mustNotInclude: [/^packages\/headless\/dist\/esm\/.*(commerce|insight)/],
  },
  {
    name: '@coveo/headless-ssr with @coveo/headless - main, defineSearchEngine, defineSearchBox and defineResultList',
    code: "export {defineSearchEngine, defineSearchBox, defineResultList} from '@coveo/headless-ssr';",
    limitKB: 167,
    mustNotInclude: [
      /^packages\/headless-ssr\/dist\/(commerce|react)\//,
      /^packages\/headless\/dist\/esm\/.*commerce/,
    ],
  },
  {
    name: '@coveo/headless-ssr with @coveo/headless - commerce, defineCommerceEngine and defineProductList',
    code: "export {defineCommerceEngine, defineProductList} from '@coveo/headless-ssr/commerce';",
    limitKB: 175,
    mustNotInclude: [
      /^packages\/headless-ssr\/dist\/(search|react)\//,
      /^packages\/headless\/dist\/esm\/.*insight/,
    ],
  },
];
