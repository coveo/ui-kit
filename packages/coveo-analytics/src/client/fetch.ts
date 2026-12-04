export const missingFetchMessage =
  'coveo.analytics sends its requests through the global `fetch`, and this runtime does not provide one. ' +
  'Provide a global `fetch`, for example with a polyfill, before the first request.';

/**
 * Reads `globalThis.fetch` on every call rather than once at import, so a `fetch` patched or
 * polyfilled after this module loads (MSW, nock, test setups) is the one used. Tests replace this
 * module with a mock (see tests/setup.js).
 */
export const fetch: typeof globalThis.fetch = (input, init) => {
  if (typeof globalThis.fetch !== 'function') {
    throw new Error(missingFetchMessage);
  }
  return globalThis.fetch(input, init);
};
