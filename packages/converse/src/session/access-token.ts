/** The session's access token, read once and replaced by each renewal, for every request. */

import {devWarn} from '@/src/internal/utils/dev-warn.js';

// A JWT this close to its expiry is renewed before the request that would carry it.
const RENEWAL_MARGIN_MS = 60_000;
// Every request that waits for a renewal would hang with one that never settles.
const RENEWAL_TIMEOUT_MS = 10_000;

const JWT = /^[\w-]+\.([\w-]+)\.[\w-]+$/;

interface TokenCheckedResult {
  success: boolean;
  /** The HTTP status, when the endpoint answered with an error. */
  status?: number;
}

export interface AccessTokenOptions {
  /** Ends the request's wait for a renewal with an `AbortError`. */
  signal?: AbortSignal;
  /** Sends without waiting for a renewal, so a log-only action survives a navigation (ADR-021). */
  atOnce?: boolean;
}

/**
 * Calls `send` with the session's access token, for `send` to put on its request, and resolves
 * with the result of its last call.
 */
export type WithAccessToken = <TResult extends TokenCheckedResult>(
  send: (accessToken: string) => Promise<TResult>,
  options?: AccessTokenOptions
) => Promise<TResult>;

/**
 * Holds a session's access token and renews it with `renewAccessToken`, by the rules that
 * `contributors/architecture.md` describes.
 */
export function holdAccessToken(config: {
  accessToken: string;
  renewAccessToken?: () => Promise<string>;
}): WithAccessToken {
  const {renewAccessToken} = config;
  let current = config.accessToken;
  if (!renewAccessToken) {
    return (send) => send(current);
  }

  let renewAheadAt = renewalTime(current);
  let renewal: Promise<string | undefined> | undefined;
  const renew = (): Promise<string | undefined> => {
    if (renewal) {
      return renewal;
    }
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(
        () => reject(new Error(`it did not settle within ${RENEWAL_TIMEOUT_MS / 1000} seconds.`)),
        RENEWAL_TIMEOUT_MS
      );
    });
    // Called once `renewal` is set, so a request the callback makes joins it.
    renewal = Promise.race([Promise.resolve().then(renewAccessToken), timeout])
      .then((token) => {
        if (typeof token !== 'string' || !token.trim()) {
          throw new Error('it resolved with a blank token.');
        }
        current = token;
        renewAheadAt = renewalTime(token);
        return token;
      })
      .catch((error: unknown) => {
        devWarn(
          `renewAccessToken failed: ${error instanceof Error ? error.message : String(error)}`
        );
        return undefined;
      })
      .finally(() => {
        clearTimeout(timer);
        renewal = undefined;
      });
    return renewal;
  };

  return async (send, {signal, atOnce = false} = {}) => {
    const renewsFirst =
      !atOnce &&
      (renewal !== undefined || (renewAheadAt !== undefined && Date.now() >= renewAheadAt));
    if (renewsFirst) {
      await unlessAborted(renew(), signal);
    }
    const sentWith = current;
    const result = await send(sentWith);
    if (result.success || (result.status !== 401 && result.status !== 419)) {
      return result;
    }
    if (renewsFirst) {
      // A token renewed since it was sent needs no renewal of its own.
      return current !== sentWith && !renewal ? send(current) : result;
    }
    // A renewal in progress may replace a token renewed since this request was sent.
    const renewed =
      renewal || current === sentWith ? await unlessAborted(renew(), signal) : current;
    return renewed === undefined ? result : send(renewed);
  };
}

// Rejects as an aborted request does, so `cancel()` doesn't wait for a renewal to settle.
function unlessAborted<T>(promise: Promise<T>, signal: AbortSignal | undefined): Promise<T> {
  if (!signal) {
    return promise;
  }
  return new Promise<T>((resolve, reject) => {
    const abort = () => reject(Object.assign(new Error('Aborted'), {name: 'AbortError'}));
    if (signal.aborted) {
      abort();
      return;
    }
    signal.addEventListener('abort', abort, {once: true});
    void promise.then(resolve, reject).finally(() => signal.removeEventListener('abort', abort));
  });
}

/**
 * When to renew `token` ahead: a minute before the `exp` of a JWT. Never for another token, or for
 * a JWT already in its last minute, which a clock that runs ahead would renew before every request.
 */
function renewalTime(token: string): number | undefined {
  const payload = JWT.exec(token)?.[1];
  if (payload === undefined) {
    return undefined;
  }
  try {
    const {exp} = JSON.parse(atob(payload.replaceAll('-', '+').replaceAll('_', '/'))) as {
      exp?: unknown;
    };
    const renewAt = typeof exp === 'number' ? exp * 1000 - RENEWAL_MARGIN_MS : undefined;
    return renewAt !== undefined && renewAt > Date.now() ? renewAt : undefined;
  } catch {
    return undefined;
  }
}
