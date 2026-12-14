import {matchPattern} from './match.js';
import type {BodyPart, Exchange} from './scenario.js';

/** A request the session sent, as the transport saw it. */
interface SentRequest {
  url: string;
  method: string;
  headers: Record<string, string>;
  keepalive: boolean;
  body: unknown;
}

/**
 * A scripted `fetch`: it answers the session's requests in order with the scenario's exchanges,
 * checks each request against its exchange's matcher, and delays the answer and each body part on
 * the (fake) timers, so the scenario's logical clock drives the stream.
 */
export interface ScriptedTransport {
  readonly fetch: typeof fetch;
  readonly sent: readonly SentRequest[];
  /** Mismatches and unexpected requests, reported when the scenario next checks. */
  readonly failures: readonly string[];
  /** The exchanges no request has used yet. */
  remaining(): readonly Exchange[];
}

const encoder = new TextEncoder();

function frame(part: BodyPart): Uint8Array {
  return encoder.encode('event' in part ? `data: ${JSON.stringify(part.event)}\n\n` : part.text);
}

function abortError(): DOMException {
  return new DOMException('This operation was aborted', 'AbortError');
}

function readHeaders(init: RequestInit | undefined): Record<string, string> {
  const headers: Record<string, string> = {};
  new Headers(init?.headers).forEach((value, key) => {
    headers[key] = value;
  });
  return headers;
}

export function createScriptedTransport(exchanges: readonly Exchange[]): ScriptedTransport {
  const queue = [...exchanges];
  const sent: SentRequest[] = [];
  const failures: string[] = [];

  const scriptedFetch = (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const index = sent.length;
    const bodyText = typeof init?.body === 'string' ? init.body : undefined;
    const request: SentRequest = {
      url: String(input),
      method: init?.method ?? 'GET',
      headers: readHeaders(init),
      keepalive: init?.keepalive === true,
      body: bodyText === undefined ? undefined : JSON.parse(bodyText),
    };
    sent.push(request);

    const exchange = queue.shift();
    if (!exchange) {
      failures.push(`request #${index + 1} was not expected: ${JSON.stringify(request.body)}`);
      return Promise.reject(new TypeError('fetch failed'));
    }
    const name = exchange.label ? `"${exchange.label}"` : `#${index + 1}`;
    const mismatch = exchange.request && matchRequest(exchange.request, request);
    if (mismatch) {
      failures.push(`request ${name} does not match: ${mismatch}`);
    }
    return respond(exchange, init?.signal ?? undefined);
  };

  return {
    fetch: scriptedFetch as typeof fetch,
    sent,
    failures,
    remaining: () => queue,
  };
}

function matchRequest(matcher: NonNullable<Exchange['request']>, request: SentRequest) {
  const {headers, ...rest} = matcher;
  const lowerCased =
    headers && Object.fromEntries(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v]));
  return matchPattern(
    {...rest, ...(lowerCased && {headers: lowerCased})},
    request as unknown as Record<string, unknown>
  );
}

function respond({response}: Exchange, signal: AbortSignal | undefined): Promise<Response> {
  return new Promise<Response>((resolve, reject) => {
    if (signal?.aborted) {
      reject(abortError());
      return;
    }
    let answered = false;
    const onAbort = () => {
      if (!answered) {
        clearTimeout(timer);
        reject(abortError());
      }
    };
    signal?.addEventListener('abort', onAbort, {once: true});

    const answer = () => {
      answered = true;
      signal?.removeEventListener('abort', onAbort);
      if (response.networkError) {
        reject(new TypeError('fetch failed'));
        return;
      }
      resolve(buildResponse(response, signal));
    };
    // Without a delay the answer comes at once, so it takes no timer on the logical clock.
    const timer = response.delayMs ? setTimeout(answer, response.delayMs) : undefined;
    if (!timer) {
      answer();
    }
  });
}

function buildResponse(response: Exchange['response'], signal: AbortSignal | undefined): Response {
  const status = response.status ?? 200;
  const headers = new Headers(response.headers);
  if (response.json !== undefined) {
    if (!headers.has('content-type')) {
      headers.set('content-type', 'application/json');
    }
    return new Response(JSON.stringify(response.json), {status, headers});
  }
  if (!headers.has('content-type')) {
    headers.set('content-type', 'text/event-stream');
  }

  const parts = response.body ?? [];
  const end = response.end ?? 'close';
  const timers: ReturnType<typeof setTimeout>[] = [];
  let finished = false;
  let failWhenDrained = false;
  const finish = (fn: () => void) => {
    if (!finished) {
      finished = true;
      fn();
    }
  };
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      signal?.addEventListener(
        'abort',
        () => {
          timers.forEach(clearTimeout);
          // A real fetch errors the body at once, before the session's own abort listener cancels
          // its reader; the session then leaves that cancel's rejection unhandled. Erroring the
          // body a microtask later lets the cancel go first, so the suite reports no unhandled
          // rejection: the README's "Known quirks" tracks it.
          queueMicrotask(() => finish(() => controller.error(abortError())));
        },
        {once: true}
      );
      // Each part waits its delay after the previous one; parts without a delay go out together.
      let at = 0;
      let immediate = true;
      const deliver = (fn: () => void) => {
        if (immediate) {
          fn();
        } else {
          timers.push(setTimeout(fn, at));
        }
      };
      for (const part of parts) {
        if (part.delayMs) {
          at += part.delayMs;
          immediate = false;
        }
        deliver(() => {
          if (!finished) {
            controller.enqueue(frame(part));
          }
        });
      }
      if (end === 'close') {
        deliver(() => finish(() => controller.close()));
      } else if (end === 'error') {
        // The connection drops once the reader has taken every part: erroring the stream earlier
        // would discard the parts still queued.
        deliver(() => {
          failWhenDrained = true;
          if ((controller.desiredSize ?? 0) > 0) {
            finish(() => controller.error(new TypeError('network error')));
          }
        });
      }
    },
    pull(controller) {
      if (failWhenDrained) {
        finish(() => controller.error(new TypeError('network error')));
      }
    },
    cancel() {
      finished = true;
      timers.forEach(clearTimeout);
    },
  });
  return new Response(stream, {status, headers});
}
