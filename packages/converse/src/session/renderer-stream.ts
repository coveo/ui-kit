/**
 * The session-wide renderer stream (`Session.a2uiMessages`): every A2-UI v1.0 message Agent
 * Gateway streamed, across all of the session's runs, in the order a renderer must process them.
 *
 * Messages are forwarded unchanged, for any A2-UI 1.0 renderer. A renderer processes them as one
 * continuous protocol stream, for the session's lifetime. The session's stream is instead the
 * concatenation of independent runs, and each run starts from whatever its own surface snapshots
 * say, so the stream keeps the two lifecycle rules that make that concatenation a valid A2-UI 1.0
 * stream. The specification (`a2ui_protocol.md`, `createSurface`) makes both cases errors, so a
 * conforming renderer rejects them; `@a2ui/web_core`'s processor, for example, throws and abandons
 * the rest of the batch it was processing:
 *
 * - a `createSurface` for a surface that is still live is preceded by a `deleteSurface` for that
 *   surface. ADR-018 defines re-creation as replacement for the session, but the specification
 *   makes it an integrity error "to try to create a surface with a `surfaceId` that already exists
 *   without first deleting it via `deleteSurface`";
 * - an `updateComponents` or `updateDataModel` for a surface that is not live is dropped: "a
 *   surface must be created before any `updateComponents` or `updateDataModel` messages can be
 *   sent to it". Such a message reaches the stream when a run, or a concurrent answer, writes to a
 *   surface that another run already deleted.
 *
 * A `deleteSurface` for a surface the stream has never created is dropped too: the specification
 * requires that the `createSurface` for its `surfaceId` was sent before. One for a surface the
 * stream created and has since deleted is forwarded, since that `createSurface` was sent; how to
 * treat it is the renderer's call. An `updateDataModel` with `value: null` is forwarded as is,
 * because the specification defines it as deleting the key.
 *
 * Only messages whose envelope `version` is `"1.0"` enter the stream: the version Agent Gateway
 * emits and the const the specification requires. Anything else is dropped, so a message from
 * another protocol version can never reach a 1.0 renderer.
 */

import {devWarn} from '@/src/internal/utils/dev-warn.js';
import type {A2uiMessage} from './types.js';

/** The A2-UI protocol version Agent Gateway emits and the renderer stream carries. */
export const RENDERER_PROTOCOL_VERSION = '1.0';

/** The session's renderer stream, the surfaces live at its end, and every surface it created. */
export interface RendererStream {
  readonly messages: readonly A2uiMessage[];
  readonly liveSurfaceIds: ReadonlySet<string>;
  readonly createdSurfaceIds: ReadonlySet<string>;
}

/** The stream of a session that has received nothing yet. */
export const EMPTY_RENDERER_STREAM: RendererStream = {
  messages: [],
  liveSurfaceIds: new Set(),
  createdSurfaceIds: new Set(),
};

const UPDATE_OPERATIONS = ['updateComponents', 'updateDataModel'] as const;
const SURFACE_OPERATIONS = ['createSurface', 'deleteSurface', ...UPDATE_OPERATIONS] as const;
/** Envelope keys that are not operations: the version, and Agent Gateway's `actionId`. */
const ENVELOPE_KEYS = new Set(['version', 'actionId']);

function isRecord(value: unknown): value is Record<string, unknown> {
  if (!value) {
    return false;
  }
  // Stryker disable next-line ConditionalExpression: JSON primitives have no envelope fields to read.
  if (typeof value !== 'object') {
    return false;
  }
  return !Array.isArray(value);
}

/**
 * Why a message cannot enter the stream, or `undefined` when it can: it must be an A2-UI 1.0
 * envelope carrying exactly one operation, and a surface operation must name its surface and
 * carry nothing else beside its `version`, an `actionId` included. A conforming renderer rejects
 * any other message, and may reject the rest of its batch with it. A single operation the session
 * does not handle is forwarded: it is the renderer's call.
 */
function envelopeRejection(message: unknown): string | undefined {
  if (!isRecord(message)) {
    return 'it is not an A2-UI message';
  }
  if (message['version'] !== RENDERER_PROTOCOL_VERSION) {
    return `its version is ${JSON.stringify(message['version'])}, not "${RENDERER_PROTOCOL_VERSION}"`;
  }
  return undefined;
}

function isA2uiMessage(message: unknown): message is A2uiMessage {
  return envelopeRejection(message) === undefined;
}

function rendererRejection(message: A2uiMessage): string | undefined {
  const operations = Object.keys(message).filter((key) => !ENVELOPE_KEYS.has(key));
  if (operations.length !== 1) {
    return `it carries ${operations.length} operations instead of exactly one`;
  }
  const [operation] = operations;
  if (!(SURFACE_OPERATIONS as readonly string[]).includes(operation)) {
    return undefined;
  }
  // The specification allows no other envelope key beside a surface operation, and Agent Gateway
  // sets `actionId` only beside its `actionResponse`.
  if ('actionId' in message) {
    return `its ${operation} carries an actionId, which A2-UI 1.0 does not allow there`;
  }
  const body = message[operation];
  return isRecord(body) && typeof body['surfaceId'] === 'string' && body['surfaceId'] !== ''
    ? undefined
    : `its ${operation} names no surfaceId`;
}

/**
 * Why the session does not accept a message, or `undefined` when it does: a message a renderer
 * would reject ({@link rendererRejection}), or an `updateDataModel` without a `value`, or whose
 * `path` has an empty token (`/a//b`, or a trailing `/`). A2-UI 1.0 requires `value`, and defines
 * a null one as deleting the key, so a missing one is invalid rather than a deletion. RFC 6901
 * reads an empty token as the `""` key, which no contract declares, while a renderer may skip the
 * token and write elsewhere, so the session and the renderer would disagree on what changed.
 */
function sessionRejection(message: unknown): string | undefined {
  if (!isA2uiMessage(message)) {
    return envelopeRejection(message);
  }
  const rejection = rendererRejection(message);
  if (rejection !== undefined) {
    return rejection;
  }
  const body = message['updateDataModel'];
  if (!isRecord(body)) {
    return undefined;
  }
  if (body['value'] === undefined) {
    return 'its updateDataModel has no value, which A2-UI 1.0 requires (null deletes the key)';
  }
  const path = body['path'];
  if (typeof path === 'string' && path !== '/' && path.split('/').slice(1).includes('')) {
    return `its updateDataModel path ${JSON.stringify(path)} has an empty token`;
  }
  return undefined;
}

/**
 * The messages the session accepts (see {@link sessionRejection}), in order; the same array when
 * it accepts every message. The session applies it to a surface snapshot before folding it, so
 * its activities, surfaces, state and renderer stream all see the same messages, and a message it
 * does not accept reaches none of them.
 */
export function inRendererProtocol(messages: readonly unknown[]): readonly unknown[] {
  const kept = messages.filter((message) => {
    const rejection = sessionRejection(message);
    if (rejection !== undefined) {
      devWarn(`A2-UI message dropped: ${rejection}.`);
    }
    return rejection === undefined;
  });
  return kept.length === messages.length ? messages : kept;
}

function operationSurfaceId(message: A2uiMessage, operation: string): string | null {
  const body = message[operation];
  if (!isRecord(body)) {
    return null;
  }
  const surfaceId = body['surfaceId'];
  // Stryker disable next-line BlockStatement,ConditionalExpression: rendererRejection validated surface IDs first.
  if (typeof surfaceId !== 'string') {
    return null;
  }
  return surfaceId;
}

/**
 * Appends the raw A2-UI messages of a surface snapshot to the session's renderer stream, which only
 * grows: a renderer feeds each new message once. See the module documentation for the lifecycle
 * rules it applies.
 */
export function appendToRendererStream(
  stream: RendererStream,
  messages: readonly unknown[]
): RendererStream {
  const appended: A2uiMessage[] = [];
  const live = new Set(stream.liveSurfaceIds);
  const created = new Set(stream.createdSurfaceIds);
  for (const message of messages) {
    if (!isA2uiMessage(message)) {
      const rejection = envelopeRejection(message);
      devWarn(`A2-UI message dropped from the renderer stream: ${rejection}.`);
      continue;
    }
    const rejection = rendererRejection(message);
    if (rejection !== undefined) {
      devWarn(`A2-UI message dropped from the renderer stream: ${rejection}.`);
      continue;
    }
    const createdId = operationSurfaceId(message, 'createSurface');
    if (createdId !== null) {
      if (live.has(createdId)) {
        appended.push({version: RENDERER_PROTOCOL_VERSION, deleteSurface: {surfaceId: createdId}});
      }
      live.add(createdId);
      created.add(createdId);
      appended.push(message);
      continue;
    }
    const deletedId = operationSurfaceId(message, 'deleteSurface');
    if (deletedId !== null) {
      if (!created.has(deletedId)) {
        devWarn(
          `A2-UI deleteSurface dropped from the renderer stream: surface "${deletedId}" was never created.`
        );
        continue;
      }
      live.delete(deletedId);
      appended.push(message);
      continue;
    }
    const targetId =
      UPDATE_OPERATIONS.map((operation) => operationSurfaceId(message, operation)).find(
        (surfaceId) => surfaceId !== null
      ) ?? null;
    if (targetId === null || live.has(targetId)) {
      appended.push(message);
    }
  }
  if (appended.length === 0) {
    return stream;
  }
  return {
    messages: [...stream.messages, ...appended],
    liveSurfaceIds: live,
    createdSurfaceIds: created,
  };
}
