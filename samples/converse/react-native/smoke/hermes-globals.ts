/**
 * Gives the bare Hermes CLI what an Expo 58 app gets from React Native, Expo and its own newer
 * Hermes, so the smoke test checks `@coveo/converse` and not the CLI's gaps:
 *
 * - `console`: React Native logs to the device; the CLI only has `print`.
 * - `TextDecoder`: newer Hermes has it built in; the CLI (v0.13.0) doesn't.
 * - `Headers`, `Request` and `Response`: `whatwg-fetch`, which React Native installs.
 * - `AbortController`: React Native has its own; the CLI takes `abort-controller`, which React
 *   Native used before it.
 * - `DOMException` and `structuredClone`: what Expo's runtime installs.
 * - `fetch`: `expo/fetch`'s native module, here a bridge to the driver (see `bridge-fetch.ts`).
 *
 * `ReadableStream` needs nothing here: Expo's Metro config injects `web-streams-polyfill` into the
 * bundle, as it does in the app.
 */
import structuredClone from '@ungap/structured-clone';
import {AbortController, AbortSignal} from 'abort-controller/dist/abort-controller';
import {DOMException} from 'expo/build/winter/DOMException';
import {Headers, Request, Response} from 'whatwg-fetch';
import {bridgeFetch} from './bridge-fetch';
import {Utf8TextDecoder} from './text-decoder';

declare const print: (...values: unknown[]) => void;

const scope = globalThis as Record<string, unknown>;

const log = (...values: unknown[]) =>
  print(
    values.map((value) => (typeof value === 'string' ? value : safeStringify(value))).join(' ')
  );
scope.console = {log, info: log, warn: log, error: log, debug: log};
scope.TextDecoder = Utf8TextDecoder;
scope.DOMException = DOMException;
scope.structuredClone = structuredClone;
scope.Headers = Headers;
scope.Request = Request;
scope.Response = Response;
scope.AbortController = AbortController;
scope.AbortSignal = AbortSignal;
scope.fetch = bridgeFetch;

function safeStringify(value: unknown): string {
  if (value instanceof Error) {
    return `${value.name}: ${value.message}`;
  }
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}
