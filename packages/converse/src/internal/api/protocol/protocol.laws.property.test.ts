import {getEventListeners} from 'node:events';
import {EventSchemas} from '@ag-ui/core';
import fc from 'fast-check';
import {afterEach, describe, expect, it, vi} from 'vitest';
import {getActivityMetadata} from './activity-metadata.js';
import {createBufferProcessor} from './buffer.js';
import {
  isSuccessResponse,
  isTransientStatus,
  readActionInFlightConflict,
  readCatalogNotSupported,
  transformError,
} from './error-handling.js';
import {parseSSEEvent} from './sse-parser.js';
import {readEventStream} from './stream.js';
import type {RawSSEEvent} from './stream-types.js';

/**
 * The executable specification of the protocol layer: the bytes the endpoint streams, read into
 * events, and the errors it answers with.
 *
 * The rules come from:
 *
 * - The buffer's TSDoc and the SSE format it reads: frames end at a blank line (LF or CRLF), a
 *   frame's `event:` names it (`message` by default), its `data:` lines join with `\n`, and any
 *   other line (a comment, `id:`, `retry:`) carries nothing. A frame the stream ends without a blank
 *   line still counts; a blank frame is none.
 * - `readEventStream`'s TSDoc: it reads the bytes in any chunking, multi-byte characters split
 *   across chunks included, reports the end once, stops at an abort with an `AbortError` (or the
 *   abort's own named error), and leaves the stream unlocked and the signal without its listener.
 * - `parseSSEEvent`'s TSDoc: it never throws, and validates in order: JSON, AG-UI schemas, a
 *   malformed `CUSTOM`, a typed payload as is, a named event, then `UNKNOWN`.
 * - `error-handling.ts`'s TSDoc: messages by failure kind and status, and the two 409 / 400 bodies
 *   the session reads, which never throw.
 */

const NUM_RUNS = 200;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/* ------------------------------------------------------------------------------------------------
 * SSE frames
 * --------------------------------------------------------------------------------------------- */

/** Characters a data line may hold, multi-byte ones included; never a line break. */
const lineChar = fc.constantFrom('a', 'Z', '0', '{', '"', ':', ' ', 'é', '€', '😀', '\t');
/** SSE drops the whitespace after `data:`, so a line that starts with some can't round-trip. */
const dataLine = fc.string({unit: lineChar, maxLength: 8}).filter((line) => !/^\s/.test(line));

interface Frame {
  event?: string;
  data: string[];
  eol: '\n' | '\r\n';
  noise: string[];
  space: boolean;
}

const frame: fc.Arbitrary<Frame> = fc.record(
  {
    event: fc.constantFrom('turn_started', 'x', 'message'),
    data: fc.array(dataLine, {minLength: 1, maxLength: 3}),
    eol: fc.constantFrom('\n' as const, '\r\n' as const),
    noise: fc.subarray([': keep-alive', 'id: 7', 'retry: 1000', 'unknown field']),
    space: fc.boolean(),
  },
  {requiredKeys: ['data', 'eol', 'noise', 'space']}
);

function serializeFrame({event, data, eol, noise, space}: Frame): string {
  const sep = space ? ': ' : ':';
  const lines = [
    ...noise,
    ...(event === undefined ? [] : [`event${sep}${event}`]),
    ...data.map((line) => `data${sep}${line}`),
  ];
  return lines.join(eol) + eol + eol;
}

/** A stream of frames, blank frames between some, and the last one maybe left unterminated. */
const sseStream = fc
  .record({
    frames: fc.array(frame, {maxLength: 5}),
    blanks: fc.array(fc.constantFrom('', '\n\n', '\r\n\r\n', ' \n\n', '\t\r\n\r\n'), {
      minLength: 5,
      maxLength: 5,
    }),
    unterminated: fc.boolean(),
  })
  .map(({frames, blanks, unterminated}) => {
    let text = frames.map((one, index) => blanks[index] + serializeFrame(one)).join('');
    if (unterminated && frames.length > 0) {
      text = text.slice(0, text.length - 2 * frames[frames.length - 1].eol.length);
    }
    const expected: RawSSEEvent[] = frames.map((one) => ({
      event: one.event ?? 'message',
      data: one.data.join('\n'),
    }));
    return {text, expected};
  });

/** Cuts `length` units into chunks at arbitrary points. */
const cuts = (length: number) =>
  fc
    .uniqueArray(fc.integer({min: 1, max: Math.max(1, length - 1)}), {maxLength: 6})
    .map((points) => [
      0,
      ...points.filter((point) => point < length).sort((a, b) => a - b),
      length,
    ]);

function split<T extends string | Uint8Array>(whole: T, points: number[]): T[] {
  const parts: T[] = [];
  for (let index = 1; index < points.length; index += 1) {
    parts.push(whole.slice(points[index - 1], points[index]) as T);
  }
  return parts;
}

/** A stream that hands out one chunk per read, as a fetch body does. */
function byteStream(chunks: readonly Uint8Array[]): ReadableStream<Uint8Array> {
  let next = 0;
  return new ReadableStream<Uint8Array>({
    pull(controller) {
      if (next < chunks.length) {
        controller.enqueue(chunks[next]);
        next += 1;
      } else {
        controller.close();
      }
    },
  });
}

/**
 * The abort error the TSDoc names for the signal's `reason`: the reason itself when it is an error
 * with its own name (an `abort()` without a reason gives a named `AbortError`), an `AbortError`
 * with its message when it is a plain `Error`, and a generic `AbortError` otherwise.
 */
function expectAbortError(
  error: unknown,
  reason: unknown,
  hasDomException = typeof DOMException !== 'undefined'
) {
  if (reason instanceof Error && reason.name && reason.name !== 'Error') {
    expect(error).toBe(reason);
    return;
  }
  expect(error).toBeInstanceOf(hasDomException ? DOMException : Error);
  expect((error as Error).name).toBe('AbortError');
  expect((error as Error).message).toBe(
    reason instanceof Error ? reason.message : 'The operation was aborted.'
  );
}

const abortReason = fc.oneof(
  fc.constant(undefined),
  fc.constantFrom('stop', 3),
  fc.constantFrom('', 'Error', 'TimeoutError', 'CustomStop').map((name) => {
    const error = new Error(`reason ${name}`);
    error.name = name;
    return error;
  })
);

describe('protocol laws', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe('SSE frames (buffer TSDoc)', () => {
    it('reads every frame once, whatever the chunking, line endings and fields it ignores', () => {
      fc.assert(
        fc.property(
          sseStream.chain((stream) =>
            cuts(stream.text.length).map((points) => ({...stream, points}))
          ),
          ({text, expected, points}) => {
            const events: RawSSEEvent[] = [];
            const processor = createBufferProcessor((event) => events.push(event));
            for (const chunk of split(text, points)) {
              processor.processChunk(chunk);
            }
            processor.flush();
            expect(events).toStrictEqual(expected);
          }
        ),
        {numRuns: NUM_RUNS}
      );
    });

    it('starts afresh after flush and after reset', () => {
      fc.assert(
        fc.property(
          sseStream,
          sseStream,
          fc.string({unit: lineChar, maxLength: 6}),
          (first, second, partial) => {
            const events: RawSSEEvent[] = [];
            const processor = createBufferProcessor((event) => events.push(event));
            processor.processChunk(first.text);
            processor.flush();
            processor.processChunk(second.text);
            processor.flush();
            processor.processChunk(`data: ${partial}`);
            processor.reset();
            processor.processChunk(first.text);
            processor.flush();
            expect(events).toStrictEqual([
              ...first.expected,
              ...second.expected,
              ...first.expected,
            ]);
          }
        ),
        {numRuns: NUM_RUNS}
      );
    });
  });

  describe('reading the byte stream (readEventStream TSDoc)', () => {
    it('emits the frames of any chunking of the bytes, reports the end once, and lets go of stream and signal', async () => {
      await fc.assert(
        fc.asyncProperty(
          sseStream.chain((stream) => {
            const bytes = new TextEncoder().encode(stream.text);
            return cuts(bytes.length).map((points) => ({...stream, chunks: split(bytes, points)}));
          }),
          fc.boolean(),
          async ({expected, chunks}, withSignal) => {
            const stream = byteStream(chunks);
            const signal = withSignal ? new AbortController().signal : undefined;
            const events: RawSSEEvent[] = [];
            const onDone = vi.fn();
            const onError = vi.fn();
            await readEventStream({
              stream,
              signal,
              onEvent: (event) => events.push(event),
              onDone,
              onError,
            });
            expect(events).toStrictEqual(expected);
            expect(onDone).toHaveBeenCalledTimes(1);
            expect(onError).not.toHaveBeenCalled();
            expect(stream.locked).toBe(false);
            if (signal) {
              expect(getEventListeners(signal, 'abort')).toHaveLength(0);
            }
          }
        ),
        {numRuns: NUM_RUNS}
      );
    });

    it('works without callbacks for the end and the errors', async () => {
      await fc.assert(
        fc.asyncProperty(
          sseStream,
          abortReason,
          fc.boolean(),
          async ({text, expected}, reason, aborted) => {
            const controller = new AbortController();
            if (aborted) {
              controller.abort(reason);
            }
            const events: RawSSEEvent[] = [];
            const read = readEventStream({
              stream: byteStream([new TextEncoder().encode(text)]),
              signal: controller.signal,
              onEvent: (event) => events.push(event),
            });
            if (aborted) {
              const error = await read.then(
                () => undefined,
                (caught: unknown) => caught
              );
              expectAbortError(error, controller.signal.reason);
              expect(events).toStrictEqual([]);
            } else {
              await read;
              expect(events).toStrictEqual(expected);
            }
          }
        ),
        {numRuns: NUM_RUNS}
      );
    });

    it('rejects an aborted signal with its abort error, reading nothing, with or without DOMException', async () => {
      await fc.assert(
        fc.asyncProperty(abortReason, fc.boolean(), async (reason, withoutDomException) => {
          if (withoutDomException) {
            vi.stubGlobal('DOMException', undefined);
          }
          const controller = new AbortController();
          controller.abort(reason);
          const pull = vi.fn();
          const stream = new ReadableStream<Uint8Array>({pull});
          const onEvent = vi.fn();
          const onDone = vi.fn();
          const onError = vi.fn();
          const error = await readEventStream({
            stream,
            signal: controller.signal,
            onEvent,
            onDone,
            onError,
          }).then(
            () => undefined,
            (caught: unknown) => caught
          );
          vi.unstubAllGlobals();
          expectAbortError(error, controller.signal.reason, !withoutDomException);
          expect(onError.mock.calls).toStrictEqual([[error]]);
          expect(onEvent).not.toHaveBeenCalled();
          expect(onDone).not.toHaveBeenCalled();
          expect(stream.locked).toBe(false);
          expect(getEventListeners(controller.signal, 'abort')).toHaveLength(0);
        }),
        {numRuns: NUM_RUNS}
      );
    });

    it('stops at an abort during the stream: no later frame, no end, one error, the stream cancelled', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.array(frame, {minLength: 1, maxLength: 5}),
          fc.nat(),
          abortReason,
          async (frames, at, reason) => {
            const stopAt = at % frames.length;
            const controller = new AbortController();
            const cancel = vi.fn();
            const encoded = frames.map((one) => new TextEncoder().encode(serializeFrame(one)));
            let next = 0;
            const stream = new ReadableStream<Uint8Array>({
              pull(streamController) {
                if (next < encoded.length) {
                  streamController.enqueue(encoded[next]);
                  next += 1;
                } else {
                  streamController.close();
                }
              },
              cancel,
            });
            const events: RawSSEEvent[] = [];
            const onDone = vi.fn();
            const onError = vi.fn();
            const error = await readEventStream({
              stream,
              signal: controller.signal,
              onEvent: (event) => {
                events.push(event);
                if (events.length === stopAt + 1) {
                  controller.abort(reason);
                }
              },
              onDone,
              onError,
            }).then(
              () => undefined,
              (caught: unknown) => caught
            );
            expectAbortError(error, controller.signal.reason);
            expect(events).toHaveLength(stopAt + 1);
            expect(onDone).not.toHaveBeenCalled();
            expect(onError.mock.calls).toStrictEqual([[error]]);
            expect(cancel).toHaveBeenCalledTimes(1);
            expectAbortError(cancel.mock.calls[0][0], controller.signal.reason);
            expect(stream.locked).toBe(false);
            expect(getEventListeners(controller.signal, 'abort')).toHaveLength(0);
          }
        ),
        {numRuns: NUM_RUNS}
      );
    });
  });

  describe('an abort while a read waits (readEventStream TSDoc: the read loop reports the abort)', () => {
    it('rejects with the abort error, never reports the end, and cancels the stream', async () => {
      await fc.assert(
        fc.asyncProperty(fc.array(frame, {maxLength: 3}), abortReason, async (frames, reason) => {
          const controller = new AbortController();
          const encoded = frames.map((one) => new TextEncoder().encode(serializeFrame(one)));
          let next = 0;
          const cancel = vi.fn();
          // A stream that is not tied to the signal: after its frames, its next read waits forever.
          const stream = new ReadableStream<Uint8Array>({
            pull(streamController) {
              if (next < encoded.length) {
                streamController.enqueue(encoded[next]);
                next += 1;
                return undefined;
              }
              return new Promise<void>(() => {});
            },
            cancel,
          });
          const events: RawSSEEvent[] = [];
          const onDone = vi.fn();
          const onError = vi.fn();
          const read = readEventStream({
            stream,
            signal: controller.signal,
            onEvent: (event) => events.push(event),
            onDone,
            onError,
          }).then(
            () => undefined,
            (caught: unknown) => caught
          );
          await new Promise((resolve) => setTimeout(resolve, 0));
          controller.abort(reason);
          const error = await read;
          expectAbortError(error, controller.signal.reason);
          expect(events).toHaveLength(frames.length);
          expect(onDone).not.toHaveBeenCalled();
          expect(onError.mock.calls).toStrictEqual([[error]]);
          expect(cancel).toHaveBeenCalledTimes(1);
          expect(stream.locked).toBe(false);
        }),
        {numRuns: 50}
      );
    });
  });

  describe('normalizing an SSE frame (parseSSEEvent TSDoc: never throws, validates in order)', () => {
    const id = fc.constantFrom('m1', 't1');
    const agUiEvent = fc.oneof(
      fc.record({
        type: fc.constant('TEXT_MESSAGE_START'),
        messageId: id,
        role: fc.constant('assistant'),
      }),
      fc.record(
        {
          type: fc.constant('TEXT_MESSAGE_CONTENT'),
          messageId: id,
          delta: fc.constantFrom('hi', 'é'),
          turnId: fc.constantFrom('', 5),
        },
        {requiredKeys: ['type', 'messageId', 'delta']}
      ),
      fc.record(
        {type: fc.constant('RUN_ERROR'), message: fc.constantFrom('boom', '')},
        {requiredKeys: ['type']}
      ),
      fc.record({
        type: fc.constant('ACTIVITY_SNAPSHOT'),
        messageId: id,
        activityType: fc.constant('a2ui-surface'),
        content: fc.constant({messages: []}),
      }),
      fc.record({
        type: fc.constant('CUSTOM'),
        name: fc.constantFrom('a', ' b '),
        value: fc.jsonValue({maxDepth: 1}),
      }),
      fc.record(
        {
          type: fc.constantFrom('RUN_STARTED', 'RUN_FINISHED'),
          threadId: id,
          runId: id,
          turnId: fc.oneof(fc.constantFrom('turn-1', ''), fc.integer()),
          conversationSessionId: fc.oneof(fc.constant('session-1'), fc.integer()),
          conversationToken: fc.oneof(fc.constant('token-1'), fc.constant(null)),
        },
        {requiredKeys: ['type', 'threadId', 'runId']}
      )
    );
    const malformed = fc.oneof(
      fc.record(
        {
          type: fc.constant('CUSTOM'),
          name: fc.oneof(fc.constantFrom('  ', ' named ', ''), fc.integer()),
          value: fc.integer(),
          payload: fc.integer(),
          // A malformed timestamp fails AG-UI's schema even with a string name.
          timestamp: fc.constant('late'),
        },
        {requiredKeys: ['type']}
      ),
      fc.record(
        {
          type: fc.constantFrom('TEXT_MESSAGE_CONTENT', 'turn_complete', 'error'),
          delta: fc.integer(),
          error: fc.constant({message: 'x'}),
        },
        {requiredKeys: ['type']}
      ),
      fc.record({type: fc.integer(), turnId: fc.constant('t')}),
      fc.record({kind: fc.constant('no type'), n: fc.integer()}),
      fc.constant([1, 2]),
      fc.constant(null),
      fc.integer(),
      fc.constant('text')
    );
    const rawEvent: fc.Arbitrary<RawSSEEvent> = fc.record({
      event: fc.constantFrom('message', '', 'turn_started', 'turn_complete'),
      data: fc.oneof(
        {weight: 3, arbitrary: agUiEvent.map((value) => JSON.stringify(value))},
        {weight: 3, arbitrary: malformed.map((value) => JSON.stringify(value))},
        {weight: 1, arbitrary: fc.constantFrom('', 'not json', '{"type":', 'true')}
      ),
    });

    /** The TSDoc's validation order, step by step. */
    function specParse({event, data}: RawSSEEvent): unknown {
      let payload: unknown;
      try {
        payload = JSON.parse(data);
      } catch {
        payload = data;
      }
      if (
        typeof payload === 'object' &&
        payload !== null &&
        typeof (payload as {type?: unknown}).type === 'string'
      ) {
        const record = payload as Record<string, unknown>;
        const result = EventSchemas.safeParse(record);
        if (result.success) {
          if (record.type !== 'RUN_STARTED' && record.type !== 'RUN_FINISHED') {
            return result.data;
          }
          const {turnId: _ignored, ...run} = result.data as Record<string, unknown>;
          return typeof record.turnId === 'string' && record.turnId
            ? {...run, turnId: record.turnId}
            : run;
        }
        if (record.type === 'CUSTOM') {
          const name =
            typeof record.name === 'string' && record.name.trim() ? record.name.trim() : 'custom';
          const value =
            'value' in record ? record.value : 'payload' in record ? record.payload : record;
          return {type: 'CUSTOM', name, value};
        }
        return record;
      }
      const name = event || 'message';
      if (name === 'message') {
        return {type: 'UNKNOWN', event: 'message', payload};
      }
      return isRecord(payload) ? {...payload, type: name} : {type: name, payload};
    }

    it('normalizes every frame by the validation order', () => {
      fc.assert(
        fc.property(rawEvent, (raw) => {
          expect(parseSSEEvent(raw)).toStrictEqual(specParse(raw));
        }),
        {numRuns: NUM_RUNS}
      );
    });

    it('never throws, whatever the frame holds', () => {
      fc.assert(
        fc.property(
          fc.record({
            event: fc.string(),
            data: fc.oneof(
              fc.string(),
              fc.jsonValue().map((value) => JSON.stringify(value))
            ),
          }),
          (raw) => {
            expect(() => parseSSEEvent(raw)).not.toThrow();
          }
        ),
        {numRuns: NUM_RUNS}
      );
    });
  });

  describe('snapshot metadata (getActivityMetadata)', () => {
    it('reads a string messageId as the id and only replace: true as replace', () => {
      fc.assert(
        fc.property(
          fc.oneof(
            fc.record(
              {
                messageId: fc.oneof(fc.constantFrom('m1', ''), fc.integer()),
                replace: fc.oneof(fc.boolean(), fc.constant('true')),
              },
              {requiredKeys: []}
            ),
            fc.constantFrom(null, undefined, 'event', 7)
          ),
          (event) => {
            const record = isRecord(event) ? event : {};
            expect(getActivityMetadata(event)).toStrictEqual({
              ...(typeof record.messageId === 'string' ? {id: record.messageId} : {}),
              ...(record.replace === true ? {replace: true} : {}),
            });
          }
        ),
        {numRuns: NUM_RUNS}
      );
    });
  });

  describe('endpoint errors (error-handling TSDoc)', () => {
    const status = fc.integer({min: 200, max: 599});

    it('counts a response as a success exactly for a 2xx status', () => {
      fc.assert(
        fc.property(status, (code) => {
          expect(isSuccessResponse(new Response(null, {status: code}))).toBe(code < 300);
        }),
        {numRuns: NUM_RUNS}
      );
    });

    it('marks 429, 502, 503 and 504 as transient, and nothing else', () => {
      fc.assert(
        fc.property(status, (code) => {
          expect(isTransientStatus(code)).toBe([429, 502, 503, 504].includes(code));
        }),
        {numRuns: NUM_RUNS}
      );
    });

    it('describes a network failure, an HTTP status, an error and anything else', () => {
      const messages: Record<number, string> = {
        400: 'Bad request',
        401: 'Authentication failed',
        403: 'Access denied',
        404: 'Not found',
        409: 'Conflict',
        429: 'Rate limit exceeded',
        500: 'Server error',
        502: 'Server error',
        503: 'Server error',
        504: 'Server error',
      };
      fc.assert(
        fc.property(
          fc.oneof(
            fc
              .constantFrom('fetch failed', 'Failed to fetch', 'x is not a function')
              .map((message) => new TypeError(message)),
            fc
              .constantFrom(...Object.keys(messages).map(Number), 418, 501, 299)
              .map((code) => new Response(null, {status: code, statusText: 'Teapot'})),
            fc.constantFrom('boom', '').map((message) => new Error(message)),
            fc.constantFrom('a string', 42, null, undefined)
          ),
          (error) => {
            const message = transformError(error);
            if (error instanceof TypeError && error.message.includes('fetch')) {
              expect(message).toMatch(/^Network error: /);
            } else if (error instanceof Response) {
              expect(message).toMatch(
                new RegExp(`^${messages[error.status] ?? `HTTP ${error.status}: Teapot$`}`)
              );
            } else if (error instanceof Error) {
              expect(message).toBe(error.message);
            } else {
              expect(message).toBe('An unexpected error occurred. Please try again.');
            }
          }
        ),
        {numRuns: NUM_RUNS}
      );
    });

    /** A body the endpoint may answer with: either error code, with or without its details, or not JSON. */
    const body = fc.oneof(
      fc
        .record(
          {
            errorCode: fc.constantFrom(
              'AGENT:ACTION_IN_FLIGHT',
              'AGENT:CATALOG_NOT_SUPPORTED',
              'OTHER'
            ),
            inFlightSequence: fc.oneof(fc.integer(), fc.constantFrom(Infinity, NaN, '3')),
            message: fc.oneof(fc.constantFrom('  Serves 1.2  ', '', '   '), fc.integer()),
          },
          {requiredKeys: ['errorCode']}
        )
        .map((value) => JSON.stringify(value)),
      fc.constantFrom('null', '7', '"text"', '[]', 'not json', '')
    );

    it('reads a 409 ACTION_IN_FLIGHT body as a conflict, with a finite sequence when it has one', async () => {
      await fc.assert(
        fc.asyncProperty(fc.constantFrom(409, 409, 400, 500), body, async (code, text) => {
          const conflict = await readActionInFlightConflict(new Response(text, {status: code}));
          let parsed: unknown;
          try {
            parsed = JSON.parse(text);
          } catch {
            parsed = undefined;
          }
          if (
            code !== 409 ||
            !isRecord(parsed) ||
            parsed['errorCode'] !== 'AGENT:ACTION_IN_FLIGHT'
          ) {
            expect(conflict).toBeUndefined();
            return;
          }
          const sequence = parsed['inFlightSequence'];
          expect(conflict).toStrictEqual(
            Number.isFinite(sequence) ? {inFlightSequence: sequence} : {}
          );
        }),
        {numRuns: NUM_RUNS}
      );
    });

    it('reads a 400 CATALOG_NOT_SUPPORTED body as its error, with the trimmed message when there is one', async () => {
      await fc.assert(
        fc.asyncProperty(fc.constantFrom(400, 400, 409, 500), body, async (code, text) => {
          const error = await readCatalogNotSupported(new Response(text, {status: code}));
          let parsed: unknown;
          try {
            parsed = JSON.parse(text);
          } catch {
            parsed = undefined;
          }
          if (
            code !== 400 ||
            !isRecord(parsed) ||
            parsed['errorCode'] !== 'AGENT:CATALOG_NOT_SUPPORTED'
          ) {
            expect(error).toBeUndefined();
            return;
          }
          const message = parsed['message'];
          const detail = typeof message === 'string' && message.trim() ? ` ${message.trim()}` : '';
          expect(error).toBe(
            `Catalog not supported: the endpoint refused the declared catalogId.${detail}`
          );
        }),
        {numRuns: NUM_RUNS}
      );
    });
  });
});
