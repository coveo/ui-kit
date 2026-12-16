/**
 * Layer 1: SSE Event Normalizer
 *
 * Transforms raw SSE {event, data} pairs into typed NormalizedStreamEvent objects.
 * Checks the AG-UI events that converse reads, with the defaults the AG-UI schemas apply, and
 * falls back to Coveo-specific events.
 *
 * Design principles:
 * - Never throws; always returns a typed event (falls back to UnknownEvent)
 * - Downstream controllers and reducers can use exhaustive switch statements
 * - Checks by hand rather than with the `@ag-ui/core` Zod schemas, so that converse loads neither
 *   `@ag-ui/core` nor Zod at runtime
 */

import type {NormalizedStreamEvent, RawSSEEvent} from './stream-types.js';

type EventRecord = Record<string, unknown>;

const isRecord = (value: unknown): value is EventRecord =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isString = (value: unknown): value is string => typeof value === 'string';

const isOptional = (value: unknown, check: (value: unknown) => boolean) =>
  value === undefined || check(value);

const hasOptionalStrings = (record: EventRecord, keys: readonly string[]) =>
  keys.every((key) => isOptional(record[key], isString));

const passesBaseCheck = (record: EventRecord) =>
  isOptional(record.timestamp, (value) => typeof value === 'number') &&
  isOptional(record.metadata, isRecord);

const isRun = (record: EventRecord) =>
  isString(record.threadId) &&
  isString(record.runId) &&
  (record.type !== 'RUN_STARTED' || hasOptionalStrings(record, ['parentRunId']));

/**
 * Check an event whose payload names its `type`.
 *
 * An event that passes its check gets the defaults of its AG-UI schema: `replace: true` on an
 * `ACTIVITY_SNAPSHOT` and `role: 'assistant'` on a `TEXT_MESSAGE_START`. A run event keeps its
 * Gateway `turnId` only when it is a non-empty string. A `CUSTOM` event that fails gets a usable
 * `name` and `value`. Every other event, and any event that fails, is returned as received.
 */
function parseTypedEvent(record: EventRecord): NormalizedStreamEvent {
  const passes = passesBaseCheck(record);

  switch (record.type) {
    case 'ACTIVITY_SNAPSHOT':
      if (
        passes &&
        record.replace === undefined &&
        isString(record.messageId) &&
        isString(record.activityType) &&
        isRecord(record.content) &&
        hasOptionalStrings(record, ['subagentRunId'])
      ) {
        return {...record, replace: true} as NormalizedStreamEvent;
      }
      break;
    case 'TEXT_MESSAGE_START':
      if (
        passes &&
        record.role === undefined &&
        isString(record.messageId) &&
        hasOptionalStrings(record, ['name', 'subagentRunId'])
      ) {
        return {...record, role: 'assistant'} as NormalizedStreamEvent;
      }
      break;
    case 'RUN_STARTED':
    case 'RUN_FINISHED':
      if (passes && isRun(record)) {
        const {turnId, ...run} = record;
        return {
          ...run,
          ...(isString(turnId) && turnId ? {turnId} : {}),
        } as NormalizedStreamEvent;
      }
      break;
    case 'CUSTOM':
      if (!passes || !isString(record.name) || !hasOptionalStrings(record, ['subagentRunId'])) {
        const name = isString(record.name) && record.name.trim() ? record.name.trim() : 'custom';
        const value =
          'value' in record ? record.value : 'payload' in record ? record.payload : record;
        return {type: 'CUSTOM', name, value} as NormalizedStreamEvent;
      }
      break;
  }

  return {...record} as NormalizedStreamEvent;
}

/**
 * Handle named SSE events that carry their type in the SSE `event:` field
 * rather than in the JSON payload (e.g. `turn_started`, `turn_complete`).
 *
 * For structured payloads, promotes the event name into the `type` field.
 * For non-object payloads, wraps them with a `type` and `payload` field.
 */
function normalizeNamedEvent(eventName: string, payload: unknown): NormalizedStreamEvent {
  if (payload && typeof payload === 'object' && !Array.isArray(payload)) {
    return {
      ...(payload as Record<string, unknown>),
      type: eventName,
    } as NormalizedStreamEvent;
  }

  return {type: eventName, payload} as unknown as NormalizedStreamEvent;
}

/**
 * Parse a raw SSE event into a typed NormalizedStreamEvent.
 *
 * Validation order:
 * 1. JSON-parse the data field
 * 2. Check a payload that names its `type` (see parseTypedEvent)
 * 3. Fall back to Coveo-specific event promotion (turn_started, turn_complete)
 * 4. Fall back to UnknownEvent
 *
 * @example
 * ```ts
 * const processor = createBufferProcessor((raw) => {
 *   const event = parseSSEEvent(raw);
 *   dispatch(event);
 * });
 * ```
 */
export function parseSSEEvent(raw: RawSSEEvent): NormalizedStreamEvent {
  let parsedPayload: unknown = raw.data;

  if (raw.data) {
    try {
      parsedPayload = JSON.parse(raw.data);
    } catch {
      // Non-JSON payloads are handled below
      parsedPayload = raw.data;
    }
  }

  if (isRecord(parsedPayload) && isString(parsedPayload.type)) {
    return parseTypedEvent(parsedPayload);
  }

  // Named SSE event without embedded `type` (e.g. event: turn_started)
  const eventName = raw.event || 'message';
  if (eventName !== 'message') {
    return normalizeNamedEvent(eventName, parsedPayload);
  }

  return {
    type: 'UNKNOWN',
    event: eventName,
    payload: parsedPayload,
  };
}
