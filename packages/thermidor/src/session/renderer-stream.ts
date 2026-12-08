/**
 * The session's A2-UI renderer stream: every A2-UI message the session has received, across all of
 * its runs, in the order a renderer applies them.
 *
 * Agent Gateway emits A2-UI 1.0, which renderers such as `@a2ui/react` consume as is, so messages
 * are neither converted nor repaired. A renderer keeps one `MessageProcessor` for the whole session
 * and refuses a stream that breaks the surface lifecycle (a `createSurface` for a surface it holds,
 * an update for one it does not); keeping that lifecycle across runs is the producer's job.
 */

import type {A2uiMessage} from './types.js';

/** The A2-UI protocol version Agent Gateway emits and renderers consume. */
export const A2UI_PROTOCOL_VERSION = '1.0';

/** The session's renderer stream, and the surfaces live at its end. */
export interface RendererStream {
  readonly messages: readonly A2uiMessage[];
  readonly liveSurfaceIds: ReadonlySet<string>;
}

/** The stream of a session that has received nothing yet. */
export const EMPTY_RENDERER_STREAM: RendererStream = {messages: [], liveSurfaceIds: new Set()};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function operationSurfaceId(message: A2uiMessage, operation: string): string | null {
  const body = message[operation];
  return isRecord(body) && typeof body['surfaceId'] === 'string' ? body['surfaceId'] : null;
}

/**
 * The A2-UI messages of one surface snapshot, in order: each `"1.0"` message as it arrived. A value
 * that is not an object, or a message of another version, is dropped.
 */
export function toRendererMessages(messages: readonly unknown[]): A2uiMessage[] {
  return messages.filter(
    (message): message is A2uiMessage =>
      isRecord(message) && message['version'] === A2UI_PROTOCOL_VERSION
  );
}

/** A `deleteSurface` for `surfaceId`, as the session sends one when it drops a surface. */
export function deleteSurfaceMessage(surfaceId: string): A2uiMessage {
  return {version: A2UI_PROTOCOL_VERSION, deleteSurface: {surfaceId}};
}

/**
 * Appends messages to the session's renderer stream, which only grows: a renderer feeds each new
 * message once. Messages are appended as the producer sent them: Agent Gateway follows the A2-UI
 * surface lifecycle across the session's runs (it sends a `deleteSurface` before every
 * `createSurface`, a no-op for a surface the renderer does not hold), so the stream needs no
 * repair. `liveSurfaceIds` tracks the surfaces live at the stream's end, so the session can delete
 * the ones it drops itself.
 */
export function appendToRendererStream(
  stream: RendererStream,
  messages: readonly A2uiMessage[]
): RendererStream {
  if (messages.length === 0) {
    return stream;
  }
  const live = new Set(stream.liveSurfaceIds);
  for (const message of messages) {
    const createdId = operationSurfaceId(message, 'createSurface');
    if (createdId !== null) {
      live.add(createdId);
      continue;
    }
    const deletedId = operationSurfaceId(message, 'deleteSurface');
    if (deletedId !== null) {
      live.delete(deletedId);
    }
  }
  return {messages: [...stream.messages, ...messages], liveSurfaceIds: live};
}
