const warnedDeprecations = new Set();

/**
 * Logs a deprecation warning in the console, once per page for a given key.
 * @param {string} key A unique identifier for the deprecated usage.
 * @param {string} message The deprecation message, without the `[Deprecated]` prefix.
 */
export function warnDeprecationOnce(key, message) {
  if (warnedDeprecations.has(key)) {
    return;
  }
  warnedDeprecations.add(key);
  console.warn(`[Deprecated] ${message}`);
}
