import {type Catalog, MessageProcessor, type SurfaceModel} from '@a2ui/web_core';
import type {WebComponentImplementation} from '@a2ui/web_core/universal';
import type {A2uiMessage} from '@coveo/converse';
import type {SessionSource} from './session-state.js';

export type ConverseProcessor = MessageProcessor<WebComponentImplementation>;
export type ConverseSurfaceModel = SurfaceModel<WebComponentImplementation>;

export interface ConverseStreamOptions {
  /** The `@coveo/converse` session whose surfaces to draw. */
  session: SessionSource;
  /** The catalogs the surfaces render with, from `createConverseCatalog`. */
  catalog: readonly Catalog<WebComponentImplementation>[];
}

/**
 * Feeds the session's A2-UI message stream (`session.a2uiMessages`) to one `@a2ui/web_core`
 * message processor and sends every action a surface dispatches back to the session. It draws
 * nothing: each surface is drawn by a `<converse-surface>` that names it.
 *
 * Framework-agnostic: create one per session, from plain JS, React, Angular or Lit.
 */
export class ConverseStream {
  readonly processor: ConverseProcessor;
  readonly session: SessionSource;
  readonly options: ConverseStreamOptions;
  private fed: readonly A2uiMessage[] = [];
  private readonly listeners = new Set<() => void>();
  private readonly unsubscribe: () => void;

  constructor(options: ConverseStreamOptions) {
    this.options = options;
    this.session = options.session;
    this.processor = new MessageProcessor<WebComponentImplementation>(
      [...options.catalog],
      async (action) => {
        await this.session.dispatchAction(action as never);
      }
    );
    this.unsubscribe = this.session.subscribe(() => this.sync());
    this.sync();
  }

  /** Calls `listener` after every change of the session, once its new messages are fed. */
  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** The surface the stream holds under `surfaceId`, once its `createSurface` has been fed. */
  getSurface(surfaceId: string): ConverseSurfaceModel | undefined {
    return this.processor.model.getSurface(surfaceId);
  }

  dispose(): void {
    this.unsubscribe();
    this.listeners.clear();
  }

  // The session's stream only grows, so only its new messages are fed. A stream that does not
  // extend the one already fed, such as a restored session's, is fed again from the start.
  private sync() {
    const messages = this.session.getSnapshot().a2uiMessages;
    const fed = this.fed;
    const extendsFed = fed.length === 0 || messages[fed.length - 1] === fed[fed.length - 1];
    if (!extendsFed) {
      for (const surfaceId of [...this.processor.model.surfacesMap.keys()]) {
        this.processor.model.deleteSurface(surfaceId);
      }
    }
    this.fed = messages;
    for (const message of messages.slice(extendsFed ? fed.length : 0)) {
      try {
        this.processor.processMessages([message as never]);
      } catch (error) {
        // A message the processor rejects is reported and skipped: the next ones still apply.
        console.error('A2-UI message rejected by the renderer', error, message);
      }
    }
    for (const listener of [...this.listeners]) {
      listener();
    }
  }
}
