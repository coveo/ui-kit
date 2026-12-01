// The CDN's `index.esm.js`: the helpers of the npm main entry, plus the loader, which the npm main entry only gets in
// v4. Why it is built this way: docs/adr/0004-export-the-cdn-loader-from-index-esm-js.md
export * from './index.js';
// On the CDN this helper loads Headless when it is called, so that this file doesn't wait for Headless before it runs.
// An explicit export takes precedence over the one that `export *` brings in.
export {bindLogDocumentOpenOnResult} from './cdn-bind-log-document-open-on-result.js';
// The CDN entries share one runtime (docs/adr/0003-share-one-runtime-across-the-cdn-entries.md), so this is the same
// loader module that `index.js` exports, and a page gets one loader whichever of the two files it uses.
export {
  applyPolyfills,
  atomicVersion,
  defineCustomElements,
  headlessVersion,
  setNonce,
} from './loader.js';

// Atomic's components need Headless too, and on a busy live page they ask for it about a second after this file runs.
// The static import that this file no longer has used to fetch and run Headless early; this keeps that early start
// without making the file wait for Headless.
import('@coveo/headless').catch(() => {});
