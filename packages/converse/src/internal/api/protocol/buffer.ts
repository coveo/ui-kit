/**
 * Layer 1: SSE Buffer Processor
 *
 * Processes raw byte chunks into discrete SSE event strings.
 * Ported and adapted from barca-sports-hydrogen buffer.ts.
 *
 * Handles both LF (\n\n) and CRLF (\r\n\r\n) event boundaries.
 */

import type {RawSSEEvent} from './stream-types.js';

export type EventProcessor = (event: RawSSEEvent) => void;

function parseRawEvent(rawEvent: string): RawSSEEvent | null {
  if (!rawEvent.trim()) {
    return null;
  }

  let eventType = 'message';
  const dataLines: string[] = [];

  // A comment (`:`), an `id:`, a `retry:` or any other line carries nothing the session reads.
  for (const line of rawEvent.split('\n')) {
    if (line.startsWith('event:')) {
      eventType = line.slice(6).trim();
    } else if (line.startsWith('data:')) {
      dataLines.push(line.slice(5).trimStart());
    }
  }

  return {
    event: eventType,
    data: dataLines.join('\n'),
  };
}

/**
 * Creates a stateful buffer processor that accumulates raw SSE bytes and
 * dispatches parsed events to the provided callback.
 *
 * @example
 * ```ts
 * const processor = createBufferProcessor((event) => {
 *   const normalized = parseSSEEvent(event);
 *   engine.mutate(applyStreamEvent(normalized));
 * });
 *
 * transport.openStream({ onChunk: (chunk) => {
 *   processor.processChunk(new TextDecoder().decode(chunk));
 * }});
 * ```
 */
export function createBufferProcessor(onEvent: EventProcessor) {
  let buffer = '';

  const processRawEvent = (rawEvent: string) => {
    const parsed = parseRawEvent(rawEvent);
    if (parsed) onEvent(parsed);
  };

  const extractAndProcessEvents = () => {
    while (true) {
      const boundaryIndex = buffer.indexOf('\n\n');
      if (boundaryIndex === -1) break;

      const rawEvent = buffer.slice(0, boundaryIndex);
      buffer = buffer.slice(boundaryIndex + 2);

      processRawEvent(rawEvent);
    }
  };

  return {
    processChunk(chunk: string) {
      // CRLF reads as LF, even when a chunk ends between the two; a frame ends at a blank line.
      buffer = (buffer + chunk).replace(/\r\n/g, '\n');
      extractAndProcessEvents();
    },

    /** Call after the stream closes to process any remaining buffered data */
    flush() {
      processRawEvent(buffer);
      buffer = '';
    },

    reset() {
      buffer = '';
    },
  };
}
