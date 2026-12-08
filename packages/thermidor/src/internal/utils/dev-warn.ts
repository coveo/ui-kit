/**
 * Dev-only diagnostic warning — INTERNAL.
 *
 * Emits a `console.warn` while developing but stays SILENT in production, so a
 * dropped/ withheld action (empty message, unresolved component, invalid
 * payload) surfaces during development without adding noise to a production
 * bundle's runtime. Gated on `process.env.NODE_ENV !== 'production'`, which
 * bundlers dead-code-eliminate for a production build.
 *
 * Without a bundler (native ESM in a browser, a CDN), `process` may not exist:
 * the warning then stays silent instead of throwing. The `process.env.NODE_ENV`
 * member expression stays literal (no optional chaining) so that bundler
 * `define` replacements still match it.
 */
export function devWarn(message: string): void {
  if (
    typeof process !== 'undefined' &&
    process.env !== undefined &&
    process.env.NODE_ENV !== 'production'
  ) {
    console.warn(`[thermidor] ${message}`);
  }
}
