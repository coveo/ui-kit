import {vi} from 'vitest';
import type {A2uiMessage, SessionSnapshot} from '@coveo/converse';
import {CATALOG_ID, createConverseCatalog, type ConverseItem} from '../catalog.js';
import {converseItems} from '../define.js';
import {ConverseStream} from '../glue/converse-stream.js';
import '../glue/converse-surface.js';
import type {ConverseSurfaceElement} from '../glue/converse-surface.js';

const IDLE: SessionSnapshot = {
  turns: [],
  initialization: undefined,
  surfaces: [],
  a2uiMessages: [],
  state: {},
  request: undefined,
  actionError: undefined,
  concurrentRequests: [],
  concurrentFailures: [],
};

/** A session double: its snapshot changes through `update`, and it records every dispatch. */
export function fakeSession() {
  let snapshot = IDLE;
  const listeners = new Set<() => void>();
  return {
    getSnapshot: () => snapshot,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    dispatchAction: vi.fn(async (_action: unknown) => {}),
    update(patch: Partial<SessionSnapshot>) {
      snapshot = {...snapshot, ...patch};
      for (const listener of [...listeners]) listener();
    },
    push(...messages: object[]) {
      this.update({a2uiMessages: [...snapshot.a2uiMessages, ...(messages as A2uiMessage[])]});
    },
  };
}

export type FakeSession = ReturnType<typeof fakeSession>;

export const createSurface = (surfaceId: string, components: object[], dataModel: object = {}) => ({
  version: '1.0',
  createSurface: {surfaceId, catalogId: CATALOG_ID, components, dataModel},
});

export const updateData = (surfaceId: string, path: string, value: unknown) => ({
  version: '1.0',
  updateDataModel: {surfaceId, path, value},
});

/** Lets Lit, the A2-UI node resolver and the context protocol settle. */
export async function settle() {
  for (let i = 0; i < 5; i++) {
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
}

/** Mounts a `<converse-surface>` for `surfaceId` on a fresh stream. */
export async function mountSurface(
  messages: object[],
  {
    surfaceId = 's1',
    items = [],
    ...attributes
  }: {
    surfaceId?: string;
    /** Items added after the shipped ones, so they add or replace components. */
    items?: ConverseItem[];
    readOnly?: boolean;
    turnFailed?: boolean;
  } = {}
) {
  const session = fakeSession();
  const stream = new ConverseStream({
    session,
    catalog: createConverseCatalog([...converseItems, ...items]),
  });
  const element = document.createElement('converse-surface') as ConverseSurfaceElement;
  element.surfaceId = surfaceId;
  element.readOnly = attributes.readOnly ?? false;
  element.turnFailed = attributes.turnFailed ?? false;
  element.stream = stream;
  document.body.replaceChildren(element);
  session.push(...messages);
  await settle();
  return {element, session, stream};
}
