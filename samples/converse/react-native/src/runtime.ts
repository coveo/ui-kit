/**
 * What `@coveo/converse` needs from the JavaScript runtime, and the one piece an Expo app on Hermes
 * has to add itself.
 */

/** The globals the SDK calls. Expo 58 provides each of them on Hermes. */
const REQUIRED_GLOBALS = [
  // Streaming `fetch` from `expo/fetch`, which Expo installs as the global `fetch`.
  'fetch',
  // React Native's `whatwg-fetch` polyfill. The SDK builds a `Request` to validate a URL before it sends it.
  'Headers',
  'Request',
  // `web-streams-polyfill`, which Expo's Metro config injects. `expo/fetch` answers with one.
  'ReadableStream',
  // Built into Hermes.
  'TextDecoder',
  'AbortController',
] as const;

/** Lists the globals from {@link REQUIRED_GLOBALS} that the runtime lacks. */
export function missingConverseGlobals(): string[] {
  const scope = globalThis as Record<string, unknown>;
  return REQUIRED_GLOBALS.filter((name) => typeof scope[name] !== 'function');
}

/** A source of random values, such as `expo-crypto`. */
export interface RandomSource {
  getRandomValues<T extends Uint8Array>(array: T): T;
  randomUUID(): string;
}

/**
 * Installs `crypto.getRandomValues` and `crypto.randomUUID` when Hermes lacks them, which it does.
 * Without them the SDK still works, but its ids fall back to `Date.now()` and `Math.random()`.
 */
export function installCrypto(source: RandomSource): void {
  const scope = globalThis as {crypto?: Partial<RandomSource>};
  const existing = scope.crypto ?? {};
  if (typeof existing.randomUUID === 'function' && typeof existing.getRandomValues === 'function') {
    return;
  }
  scope.crypto = {
    ...existing,
    getRandomValues: existing.getRandomValues ?? ((array) => source.getRandomValues(array)),
    randomUUID: existing.randomUUID ?? (() => source.randomUUID()),
  };
}
