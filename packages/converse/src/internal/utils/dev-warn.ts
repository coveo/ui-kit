/**
 * Dev-only diagnostic warning — INTERNAL.
 *
 * Emits a `console.warn` while developing but stays SILENT in production, so a
 * dropped/ withheld action (empty message, unresolved component, invalid
 * payload) surfaces during development without adding noise to a production
 * bundle's runtime. Gated on `process.env.NODE_ENV !== 'production'`, which
 * bundlers replace at build time.
 *
 * Keep that expression literal and unguarded: a `typeof process` check would
 * survive a development build that runs in a browser, where `process` doesn't
 * exist, and silence the warning there; optional chaining would stop bundler
 * replacements from matching it. The `try` covers the unbundled case instead.
 */
export function devWarn(message: string): void {
  try {
    // oxlint-disable-next-line no-restricted-globals -- bundlers replace `process.env.NODE_ENV` at build time, and the `try` covers runtimes without `process`.
    if (process.env.NODE_ENV !== 'production') {
      console.warn(`[converse] ${message}`);
    }
  } catch {
    // No `process` (native ESM, a CDN) or a `process.env` that throws when read: stay silent.
  }
}
