/**
 * The session's component state (ADR-018): the validated data model of every surface, keyed by
 * surface id, across every turn.
 */

import type {ContractsSchema} from './contracts.js';
import {
  DELETED_VALUE,
  deriveNodeIdentityRegistry,
  registerNodeIdentities,
  readUpdateDataModelOps,
  validateInboundOp,
  validateInlineDataModel,
} from './in-transit-validation.js';
import type {A2uiState, Activity} from './types.js';

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Applies the just-arrived activity's messages to the session's `A2uiState`, in order. A
 * `createSurface` or `deleteSurface` ends the surface's stored state, as it ends the renderer's data
 * model, so a surface re-created under a live id starts afresh: from the validated node states of
 * the `createSurface`'s inline `dataModel`, or empty. Its `updateDataModel` ops are applied
 * after in-transit validation. The node-identity registry is
 * derived from `activities`, every run's folded activities in order BEFORE this snapshot, so an
 * op on a surface an earlier turn created resolves (ADR-018). Each message of the snapshot then
 * applies its own identities as it is reached, so a write is validated against the components the
 * renderer holds when it applies it, not those a later message of the snapshot sets: batching
 * messages into one snapshot or splitting them across several gives the same state. Each op runs
 * through {@link validateInboundOp}: FORWARD writes the validated value at its
 * JSON Pointer within `state[surfaceId]` (shallow copy); DROP leaves state
 * untouched, so the prior rendered value stays. Returns the input reference
 * unchanged when nothing is forwarded.
 */
export function applyInboundOps(
  state: A2uiState,
  activities: readonly Activity[],
  content: Record<string, unknown>,
  contracts: ContractsSchema | undefined
): A2uiState {
  let next = state;
  for (const write of inboundWrites(activities, content, contracts)) {
    if (write.kind === 'end') {
      if (write.surfaceId in next) {
        const {[write.surfaceId]: _ended, ...rest} = next;
        next = rest;
      }
      continue;
    }
    // Per surface: every surface has a `root` node, so a shared node id would
    // collide at one top-level pointer without scoping the write by surface.
    const surfaceState = isRecord(next[write.surfaceId])
      ? (next[write.surfaceId] as A2uiState)
      : {};
    const written = setAtPointer(surfaceState, write.path, write.value);
    // A write that changes nothing (deleting what is not there) keeps the state's identity.
    if (written !== surfaceState) {
      next = {...next, [write.surfaceId]: written};
    }
  }
  return next;
}

type InboundWrite =
  | {kind: 'end'; surfaceId: string}
  | {kind: 'write'; surfaceId: string; path: string; value: unknown};

/** The surfaces an activity's messages end and the validated writes they forward, in order. */
function* inboundWrites(
  activities: readonly Activity[],
  content: Record<string, unknown>,
  contracts: ContractsSchema | undefined
): Generator<InboundWrite> {
  // Without an injected contract there is nothing to validate ops against, so
  // no op is forwarded and the state is left unchanged.
  const messages = content['messages'];
  if (!contracts || !Array.isArray(messages)) {
    return;
  }

  const registry = deriveNodeIdentityRegistry(activities);
  for (const message of messages) {
    registerNodeIdentities(registry, message);
    const ended = endedSurfaceId(message);
    if (ended !== undefined) {
      yield {kind: 'end', surfaceId: ended};
      // A `createSurface`'s inline `dataModel` is the surface's initial data model: the renderer
      // starts from it, so the state does too, as from a whole-model write right after.
      const model = validateInlineDataModel(ended, createdDataModel(message), registry, contracts);
      // Stryker disable next-line ConditionalExpression: a write of no model leaves the state as it is.
      if (model) {
        // Stryker disable next-line StringLiteral: only 'end' is compared, and the write follows the end of its surface, so it meets no unrecorded write.
        yield {kind: 'write', surfaceId: ended, path: '', value: model};
      }
      continue;
    }
    for (const op of readUpdateDataModelOps([message])) {
      const decision = validateInboundOp(op, registry, contracts);
      if (decision.kind === 'forward') {
        // Stryker disable next-line StringLiteral: only 'end' is compared.
        yield {kind: 'write', surfaceId: op.surfaceId, path: decision.path, value: decision.value};
      }
    }
  }
}

/**
 * The writes of answers applied without being recorded in a run (ADR-020): by surface id, the
 * validated value at each JSON Pointer, in the order written. In memory only: never serialized.
 */
export type UnrecordedState = ReadonlyMap<string, ReadonlyMap<string, unknown>>;

export const EMPTY_UNRECORDED_STATE: UnrecordedState = new Map();

/**
 * A layer value for a parent object a write created: it keeps an object that is there, and
 * creates an empty one otherwise. The renderer creates the missing parents of a write and keeps
 * them when the write is later replaced or deleted, so the layer keeps them too.
 */
const ENSURED_OBJECT: unique symbol = Symbol('converse.ensuredObject');

/** The JSON Pointer of a surface's whole data model, as `readUpdateDataModelOps` reads it. */
const WHOLE_DATA_MODEL = '';

/** An unrecorded answer's `updateDataModel` messages that pass validation, and their writes. */
export interface UnrecordedWrites {
  messages: readonly unknown[];
  writes: readonly {surfaceId: string; path: string; value: unknown}[];
}

/**
 * Keeps the messages of an unrecorded answer that only update the data model of a node the
 * recorded runs hold, and whose value its contract accepts, so the state and the renderer stream
 * receive the same writes. Any other message, such as a new surface or component, is left out, and
 * so is a write of a surface's whole data model: it would also replace surface-level keys, such as
 * the loading flag that `session.surfaces` reads from the recorded runs alone.
 */
export function acceptUnrecordedWrites(
  messages: readonly unknown[],
  activities: readonly Activity[],
  contracts: ContractsSchema
): UnrecordedWrites {
  const accepted: unknown[] = [];
  const writes: {surfaceId: string; path: string; value: unknown}[] = [];
  let registry: ReturnType<typeof deriveNodeIdentityRegistry> | undefined;
  for (const message of messages) {
    const [op] = isDataModelUpdate(message) ? readUpdateDataModelOps([message]) : [];
    if (!op || op.path === WHOLE_DATA_MODEL) {
      continue;
    }
    registry ??= deriveNodeIdentityRegistry(activities);
    const decision = validateInboundOp(op, registry, contracts);
    if (decision.kind === 'forward') {
      accepted.push(message);
      writes.push({surfaceId: op.surfaceId, path: decision.path, value: decision.value});
    }
  }
  return {messages: accepted, writes};
}

function isDataModelUpdate(message: unknown): boolean {
  return (
    isRecord(message) &&
    'updateDataModel' in message &&
    !('createSurface' in message || 'updateComponents' in message || 'deleteSurface' in message)
  );
}

/** Adds `writes` on top of the layer; a write replaces the layer's values at and under its path. */
export function applyUnrecordedWrites(
  layer: UnrecordedState,
  writes: UnrecordedWrites['writes']
): UnrecordedState {
  if (writes.length === 0) {
    return layer;
  }
  const next = new Map(layer);
  for (const {surfaceId, path, value} of writes) {
    const surfaceWrites = new Map<string, unknown>();
    for (const [written, writtenValue] of next.get(surfaceId) ?? new Map<string, unknown>()) {
      if (isAtOrUnder(written, path)) {
        continue;
      }
      // A write under a value that is no object (a deleted one included) replaces it with an
      // object, as the renderer does with the missing parents of a write.
      const replaced =
        value !== DELETED_VALUE &&
        isAtOrUnder(path, written) &&
        writtenValue !== ENSURED_OBJECT &&
        !isRecord(writtenValue);
      surfaceWrites.set(written, replaced ? {} : writtenValue);
    }
    if (value !== DELETED_VALUE) {
      for (const parent of parentPaths(path)) {
        if (!surfaceWrites.has(parent)) {
          surfaceWrites.set(parent, ENSURED_OBJECT);
        }
      }
    }
    surfaceWrites.set(path, value);
    next.set(surfaceId, surfaceWrites);
  }
  return next;
}

/**
 * Updates the layer for a recorded activity's messages, so that it reads as the renderer applies
 * them in order: the surfaces they end are dropped, values at or under a path they write are
 * dropped, and a value above that path takes the recorded write.
 */
export function releaseUnrecordedState(
  layer: UnrecordedState,
  activities: readonly Activity[],
  content: Record<string, unknown>,
  contracts: ContractsSchema | undefined
): UnrecordedState {
  // Stryker disable next-line ConditionalExpression,BlockStatement: a shortcut that skips validating the activity; the loop below returns the same empty layer.
  if (layer.size === 0) {
    return layer;
  }
  let next = layer;
  for (const write of inboundWrites(activities, content, contracts)) {
    const surfaceWrites = next.get(write.surfaceId);
    if (!surfaceWrites) {
      continue;
    }
    const kept =
      write.kind === 'end'
        ? new Map<string, unknown>()
        : rebaseUnrecordedWrites(surfaceWrites, write.path, write.value);
    if (kept === surfaceWrites) {
      continue;
    }
    const released = new Map(next);
    if (kept.size === 0) {
      released.delete(write.surfaceId);
    } else {
      released.set(write.surfaceId, kept);
    }
    next = released;
  }
  return next;
}

function rebaseUnrecordedWrites(
  writes: ReadonlyMap<string, unknown>,
  path: string,
  value: unknown
): ReadonlyMap<string, unknown> {
  let changed = false;
  const kept = new Map<string, unknown>();
  for (const [written, writtenValue] of writes) {
    if (isAtOrUnder(written, path)) {
      changed = true;
    } else if (isAtOrUnder(path, written) && writtenValue !== ENSURED_OBJECT) {
      changed = true;
      // Deleting under a deleted value leaves it deleted: the renderer has nothing there to delete.
      if (writtenValue === DELETED_VALUE && value === DELETED_VALUE) {
        kept.set(written, writtenValue);
        continue;
      }
      const parent = isRecord(writtenValue) ? (writtenValue as A2uiState) : {};
      kept.set(written, setAtPointer(parent, path.slice(written.length), value));
    } else {
      kept.set(written, writtenValue);
    }
  }
  return changed ? kept : writes;
}

export function overlayUnrecordedState(state: A2uiState, layer: UnrecordedState): A2uiState {
  let next = state;
  for (const [surfaceId, writes] of layer) {
    const original = isRecord(next[surfaceId]) ? (next[surfaceId] as A2uiState) : {};
    let surfaceState = original;
    for (const [path, value] of writes) {
      surfaceState = setAtPointer(surfaceState, path, value);
    }
    // Writes that change nothing (deleting what is not there) keep the state's identity.
    if (surfaceState !== original) {
      next = {...next, [surfaceId]: surfaceState};
    }
  }
  return next;
}

/** The JSON Pointers of the objects above `path`, outermost first (`/a/b/c` → `/a`, `/a/b`). */
function parentPaths(path: string): string[] {
  const tokens = path.split('/').slice(1, -1);
  return tokens.map((_, index) => `/${tokens.slice(0, index + 1).join('/')}`);
}

function readAtPointer(state: A2uiState, segments: readonly string[]): unknown {
  let cursor: unknown = state;
  for (const segment of segments) {
    // Stryker disable next-line ConditionalExpression,LogicalOperator,BlockStatement: the layer ensures parents outermost first, on validated paths, so the walk meets only own keys of objects.
    if (!isRecord(cursor) || !Object.hasOwn(cursor, segment)) {
      return undefined;
    }
    cursor = (cursor as Record<string, unknown>)[segment];
  }
  return cursor;
}

function isAtOrUnder(path: string, ancestor: string): boolean {
  return path === ancestor || path.startsWith(`${ancestor}/`);
}

/** The inline `dataModel` of a `createSurface` message, if it is one and has one. */
function createdDataModel(message: unknown): unknown {
  const createSurface = isRecord(message) ? message['createSurface'] : undefined;
  return isRecord(createSurface) ? createSurface['dataModel'] : undefined;
}

/** The surface a `createSurface` or `deleteSurface` message starts or ends, if it is one. */
function endedSurfaceId(message: unknown): string | undefined {
  if (!isRecord(message)) {
    return undefined;
  }
  const operation = message['createSurface'] ?? message['deleteSurface'];
  return isRecord(operation) && typeof operation['surfaceId'] === 'string'
    ? operation['surfaceId']
    : undefined;
}

/**
 * Writes `value` at the RFC 6901 JSON Pointer `path` in a structurally shared
 * copy of `state`, creating intermediate objects as needed and leaving sibling
 * values untouched — the same leaf-write, sibling-preserving semantics the
 * frozen renderer's data model applies. The root pointer `""` replaces the whole
 * data model. {@link DELETED_VALUE} removes the key instead, as the renderer's
 * v1.0 data model does for a null value, and leaves `state` as is when nothing
 * is there; at the root it empties the whole data model. Never mutates the input
 * `state`.
 */
function setAtPointer(state: A2uiState, path: string, value: unknown): A2uiState {
  // RFC 6901: every token after the leading "/" is a key, the empty one included.
  // The root pointer "" has no token.
  const segments = path
    .split('/')
    .slice(1)
    .map((segment) => segment.replace(/~1/g, '/').replace(/~0/g, '~'));
  if (value === DELETED_VALUE) {
    return deleteAtPointer(state, segments);
  }
  if (value === ENSURED_OBJECT) {
    return isRecord(readAtPointer(state, segments)) ? state : setAtPointer(state, path, {});
  }
  if (segments.length === 0) {
    return isRecord(value) ? (value as A2uiState) : state;
  }

  const root: Record<string, unknown> = {...state};
  let cursor = root;
  for (let index = 0; index < segments.length - 1; index += 1) {
    const segment = segments[index];
    const existing = cursor[segment];
    const clone: Record<string, unknown> = isRecord(existing) ? {...existing} : {};
    cursor[segment] = clone;
    cursor = clone;
  }
  cursor[segments[segments.length - 1]] = value;
  return root;
}

function deleteAtPointer(state: A2uiState, segments: readonly string[]): A2uiState {
  // The root pointer deletes the whole data model; an empty one keeps its identity.
  if (segments.length === 0) {
    return Object.keys(state).length === 0 ? state : {};
  }
  const [head, ...rest] = segments;
  if (!Object.hasOwn(state, head)) {
    return state;
  }
  if (rest.length === 0) {
    const {[head]: _deleted, ...kept} = state;
    return kept;
  }
  const child = state[head];
  // Stryker disable next-line ConditionalExpression,BlockStatement: validated paths never descend into a value that is no object.
  if (!isRecord(child)) {
    return state;
  }
  const updated = deleteAtPointer(child as A2uiState, rest);
  return updated === child ? state : {...state, [head]: updated};
}
