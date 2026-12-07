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
 * Nothing else is needed. A `deleteSurface` for a surface that is not live is forwarded: the
 * specification makes it no error, and how to treat it is the renderer's call. An `updateDataModel`
 * with `value: null` is forwarded as is, because the specification defines it as deleting the key.
 *
 * Only messages whose envelope `version` is `"1.0"` enter the stream: the version Agent Gateway
 * emits and the const the specification requires. Anything else is dropped, so a message from
 * another protocol version can never reach a 1.0 renderer.
 */

import {devWarn} from '@/src/internal/utils/dev-warn.js';
import type {A2uiMessage} from './types.js';

/** The A2-UI protocol version Agent Gateway emits and the renderer stream carries. */
export const RENDERER_PROTOCOL_VERSION = '1.0';

/** The session's renderer stream, and the surfaces live at its end. */
export interface RendererStream {
  readonly messages: readonly A2uiMessage[];
  readonly liveSurfaceIds: ReadonlySet<string>;
}

/** The stream of a session that has received nothing yet. */
export const EMPTY_RENDERER_STREAM: RendererStream = {messages: [], liveSurfaceIds: new Set()};

const UPDATE_OPERATIONS = ['updateComponents', 'updateDataModel'] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function isA2uiMessage(message: unknown): message is A2uiMessage {
  return isRecord(message) && message['version'] === RENDERER_PROTOCOL_VERSION;
}

function operationSurfaceId(message: A2uiMessage, operation: string): string | null {
  const body = message[operation];
  return isRecord(body) && typeof body['surfaceId'] === 'string' ? body['surfaceId'] : null;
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
  for (const message of messages) {
    if (!isA2uiMessage(message)) {
      devWarn(
        `A2-UI message dropped from the renderer stream: its version is not "${RENDERER_PROTOCOL_VERSION}".`
      );
      continue;
    }
    const createdId = operationSurfaceId(message, 'createSurface');
    if (createdId !== null) {
      if (live.has(createdId)) {
        appended.push({version: RENDERER_PROTOCOL_VERSION, deleteSurface: {surfaceId: createdId}});
      }
      live.add(createdId);
      appended.push(message);
      continue;
    }
    const deletedId = operationSurfaceId(message, 'deleteSurface');
    if (deletedId !== null) {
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
  return {messages: [...stream.messages, ...appended], liveSurfaceIds: live};
}
