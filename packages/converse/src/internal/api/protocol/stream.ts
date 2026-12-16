/**
 * Layer 1: Stream Utilities
 *
 * Consumes a ReadableStream of SSE bytes and emits parsed raw SSE frames.
 * This utility is transport-level and intentionally domain agnostic.
 */

import {createBufferProcessor} from './buffer.js';
import type {RawSSEEvent} from './stream-types.js';

export interface ReadEventStreamOptions {
  stream: ReadableStream<Uint8Array>;
  onEvent: (event: RawSSEEvent) => void;
  signal?: AbortSignal;
  onDone?: () => void;
  onError?: (error: unknown) => void;
}

function createAbortError(reason?: unknown): Error {
  if (reason instanceof Error) {
    if (!reason.name || reason.name === 'Error') {
      if (typeof DOMException !== 'undefined') {
        return new DOMException(reason.message, 'AbortError');
      }
      const fallback = new Error(reason.message);
      fallback.name = 'AbortError';
      return fallback;
    }
    return reason;
  }

  if (typeof DOMException !== 'undefined') {
    return new DOMException('The operation was aborted.', 'AbortError');
  }

  const error = new Error('The operation was aborted.');
  error.name = 'AbortError';
  return error;
}

/**
 * Read an SSE byte stream and invoke callbacks with parsed raw events.
 */
export async function readEventStream({
  stream,
  onEvent,
  signal,
  onDone,
  onError,
}: ReadEventStreamOptions): Promise<void> {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  const processor = createBufferProcessor(onEvent);

  const handleAbort = () => {
    // A fetch body that shares the signal is already errored by the abort, and
    // cancelling an errored stream rejects. The read loop reports the abort, so
    // that rejection is handled here instead of surfacing as unhandled.
    // Only registered on a signal.
    reader.cancel(createAbortError(signal!.reason)).catch(() => {});
  };

  signal?.addEventListener('abort', handleAbort);

  try {
    // An aborted signal stops the loop before the first read, and between reads.
    while (true) {
      if (signal?.aborted) {
        throw createAbortError(signal.reason);
      }

      const {done, value} = await reader.read();

      if (done) {
        // Cancelling the reader on an abort ends a pending read as if the stream were done.
        if (signal?.aborted) {
          throw createAbortError(signal.reason);
        }
        break;
      }

      processor.processChunk(decoder.decode(value, {stream: true}));
    }

    // The bytes of a character the stream ended in the middle of.
    processor.processChunk(decoder.decode());
    processor.flush();
    onDone?.();
  } catch (error) {
    onError?.(error);
    throw error;
  } finally {
    signal?.removeEventListener('abort', handleAbort);
    reader.releaseLock();
  }
}
