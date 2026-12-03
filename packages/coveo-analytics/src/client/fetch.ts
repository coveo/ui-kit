// Node.js 24, every supported browser and React Native provide `fetch` globally, so the package
// ships no fetch polyfill. Tests replace this module with a mock (see tests/setup.js).
export const fetch = globalThis.fetch;
