// The CDN's `index.js`, deprecated in favor of `index.esm.js`. The warning is a plain `console.warn` because the shared
// deprecation helper would add a request to every page that loads this file.
console.warn(
  "[Deprecated] The Atomic CDN's `index.js` is deprecated and will be removed in Atomic v4. Import from `index.esm.js` in the same folder instead, which exports everything `index.js` exports."
);

export * from './loader.js';
