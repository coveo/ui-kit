/**
 * In-transit validation of inbound `updateDataModel` ops — the single place the
 * core validates an op against its per-component contract before forwarding it.
 * Two pure functions:
 *
 * 1. {@link deriveNodeIdentityRegistry} re-derives, from the folded activity
 *    list, a per-surface `surfaceId -> (nodeId -> component discriminant)` map
 *    used only to ROUTE an op to its component's contract (no state values).
 * 2. {@link validateInboundOp} resolves the op, finds the owning component's
 *    `*State` schema in the INJECTED `contracts`, and validates the value
 *    against the whole `*State` (whole-component op) or its field sub-schema
 *    (partial op). Conforming ops are FORWARDED; non-conforming, rejected, and
 *    no-`*State`-schema ops are DROPPED.
 *
 * Both derive from the activity list rather than mutable state, so folding the
 * same sequence twice yields deeply-equal turns.
 */

import {parseWithoutUndeclaredAnalyticsRefs} from './analytics-ref-compat.js';
import type {ContractsSchema, ObjectSchema, ParsableSchema} from './contracts.js';
import {SURFACE_ACTIVITY_KIND} from './fold.js';
import {resolveOperation} from './resolve-operation.js';
import {statePath} from './state-path.js';
import type {Activity} from './types.js';

/**
 * A per-surface node-identity registry: for each `surfaceId`, the map from a
 * node `id` present in that surface to its PascalCase `component` discriminant.
 * Used ONLY to route an op to the owning component's contract; never a state
 * store.
 */
export type NodeIdentityRegistry = Map<string, Map<string, string>>;

/**
 * The minimal shape of an inbound `updateDataModel` op this module reads: the
 * target JSON Pointer `path` and the op `value` to validate. A whole-component
 * op carries the whole `*State` value; a partial op carries the sub-path value.
 */
export interface InboundUpdateDataModelOp {
  readonly surfaceId: string;
  /** The JSON Pointer the op writes at; `""` (the root) replaces the surface's whole data model. */
  readonly path: string;
  readonly value: unknown;
}

/**
 * The value of a forwarded op that deletes the key at its path: an A2-UI 1.0 `updateDataModel`
 * whose `value` is null. Writers remove the key instead of storing a value. In memory
 * only: it never reaches serialized state.
 */
export const DELETED_VALUE: unique symbol = Symbol('thermidor.deletedValue');

/**
 * The decision produced by {@link validateInboundOp}: either FORWARD the op
 * (the value conforms to the contract and may flow into the renderer's data
 * model) or DROP it (rejected, non-conforming, or no `*State` schema), leaving
 * the renderer's data model unchanged.
 */
export type InTransitDecision =
  | {readonly kind: 'forward'; readonly path: string; readonly value: unknown}
  | {readonly kind: 'drop'; readonly reason: InTransitDropReason};

/** Why an op was dropped, for a dev-only diagnostic. */
type InTransitDropReason =
  /** `resolveOperation` rejected the path (outside `/state`, unknown/absent id). */
  | 'unresolved-path'
  /** No node-identity entry for the resolved node id (surface not yet folded). */
  | 'unknown-node-identity'
  /** No generated `*State` schema for the resolved component. */
  | 'no-state-schema'
  /** The op value failed validation against the contract. */
  | 'invalid-value';

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Re-derives the per-surface node-identity registry from a turn's folded
 * activity list. Walks each `a2ui-surface` activity's `messages[]`, mirroring
 * the surface lifecycle: `createSurface` (re)creates a surface and REPLACES its
 * identities, `updateComponents` MERGES incrementally, and `deleteSurface`
 * REMOVES the surface so a later stale action or `/state` update no longer
 * resolves. Within a surface, later messages for the same `id` overwrite earlier
 * identity, mirroring the renderer's last-write-wins composition.
 *
 * Pure: same activities in, deeply-equal registry out; no module-level state.
 */
export function deriveNodeIdentityRegistry(activities: readonly Activity[]): NodeIdentityRegistry {
  const registry: NodeIdentityRegistry = new Map();

  for (const activity of activities) {
    if (activity.kind !== SURFACE_ACTIVITY_KIND) {
      continue;
    }
    const messages = activity.payload['messages'];
    if (!Array.isArray(messages)) {
      continue;
    }
    for (const message of messages) {
      registerMessage(registry, message);
    }
  }

  return registry;
}

/**
 * Applies one message's node identities to `registry`, in place: a `createSurface` replaces the
 * surface's identities, an `updateComponents` merges into them, and a `deleteSurface` removes them.
 * Any other message changes nothing.
 */
export function registerNodeIdentities(registry: NodeIdentityRegistry, message: unknown): void {
  registerMessage(registry, message);
}

function registerMessage(registry: NodeIdentityRegistry, message: unknown): void {
  if (!isRecord(message)) {
    return;
  }

  // `deleteSurface` removes the surface's identities: a later stale action or
  // `/state` update for a deleted surface must no longer resolve.
  const deleteSurface = message['deleteSurface'];
  if (isRecord(deleteSurface)) {
    const surfaceId = deleteSurface['surfaceId'];
    if (typeof surfaceId === 'string' && surfaceId.length > 0) {
      registry.delete(surfaceId);
    }
    return;
  }

  // `createSurface` (re)creates the surface — its identities REPLACE any prior
  // ones for that surfaceId. `updateComponents` is incremental — it MERGES into
  // the existing identities. Both carry a `surfaceId` and a `components[]` list.
  const createSurface = message['createSurface'];
  const updateComponents = message['updateComponents'];
  const envelope = createSurface ?? updateComponents;
  if (!isRecord(envelope)) {
    return;
  }
  const surfaceId = envelope['surfaceId'];
  // A2-UI 1.0 makes a `createSurface`'s `components` optional: without them the surface starts
  // with none, so its earlier identities still end.
  const components =
    isRecord(createSurface) && envelope['components'] === undefined ? [] : envelope['components'];
  if (typeof surfaceId !== 'string' || surfaceId.length === 0 || !Array.isArray(components)) {
    return;
  }

  let nodes = registry.get(surfaceId);
  if (!nodes || isRecord(createSurface)) {
    // Fresh map on createSurface (replace); reuse on updateComponents (merge).
    nodes = new Map();
    registry.set(surfaceId, nodes);
  }
  for (const component of components) {
    registerNode(nodes, component);
  }
}

function registerNode(nodes: Map<string, string>, node: unknown): void {
  if (!isRecord(node)) {
    return;
  }
  // NEW single-identity shape: `id` + top-level `component` discriminant.
  const id = node['id'];
  const discriminant = node['component'];
  if (
    typeof id === 'string' &&
    id.length > 0 &&
    typeof discriminant === 'string' &&
    discriminant.length > 0
  ) {
    nodes.set(id, discriminant);
  }
}

/**
 * The structural shape of a resolved component-state schema: a Zod object whose
 * `.shape` we walk for sub-paths and whose `.safeParse` validates a value.
 */
type StateObjectSchema = ObjectSchema;

/**
 * Resolves the whole `*State` Zod schema for a component from its PascalCase
 * `component` discriminant, by finding the matching member of the INJECTED
 * `contracts` (whose discriminator is `component`) and reading its `state`
 * object.
 *
 * Returns `undefined` when no contract declares that discriminant OR when the
 * matching contract declares no `state` object — the "no `*State` schema"
 * case, for which the caller drops the op.
 *
 * The contract is INJECTED (never imported), so the core stays decoupled from
 * any concrete contract package (the design's `findComponentContract`).
 */
export function findComponentContract(
  discriminant: string,
  contracts: ContractsSchema
): StateObjectSchema | undefined {
  const member = contracts.options.find(
    (candidate) => candidate.shape.component.value === discriminant
  );
  if (!member) {
    return undefined;
  }
  const stateField = member.shape.state;
  if (!stateField) {
    return undefined;
  }
  const unwrapped = unwrapOptional(stateField);
  return isObjectSchema(unwrapped) ? unwrapped : undefined;
}

function unwrapOptional(schema: ParsableSchema): ParsableSchema {
  const candidate = schema as {unwrap?: () => ParsableSchema};
  return typeof candidate.unwrap === 'function' ? candidate.unwrap() : schema;
}

function isObjectSchema(schema: ParsableSchema): schema is StateObjectSchema {
  return isRecord((schema as {shape?: unknown}).shape);
}

/**
 * Derives the `State_Field_Schema` at a sub-path beneath `statePath(id)` by
 * walking the `*State` object's `.shape` one segment at a time (unwrapping
 * optionals between hops). Returns `undefined` when the sub-path does not
 * address a declared field (an unknown field, or a descent through a non-object
 * field), for which the caller drops the op.
 *
 * No merged whole state is ever reconstructed.
 */
function stateFieldSchema(
  stateSchema: StateObjectSchema,
  segments: readonly string[]
): ParsableSchema | undefined {
  let current: ParsableSchema = stateSchema;
  for (const segment of segments) {
    const unwrapped = unwrapOptional(current);
    if (!isObjectSchema(unwrapped)) {
      return undefined;
    }
    // Own keys only: `constructor` or `__proto__` is no declared field.
    if (!Object.hasOwn(unwrapped.shape, segment)) {
      return undefined;
    }
    const next = unwrapped.shape[segment];
    if (!next) {
      return undefined;
    }
    current = next;
  }
  return current;
}

/**
 * Validates an inbound `updateDataModel` op in transit and returns the
 * FORWARD/DROP decision. Pure with respect to `(op, registry, contracts)`.
 *
 * - Resolves the op via `resolveOperation` against the ids present in the op's
 *   surface. A REJECTED op is dropped (`unresolved-path`).
 * - Looks up the resolved node's `component` discriminant in the registry and
 *   resolves its `*State` schema via {@link findComponentContract} from the
 *   INJECTED `contracts`. A missing identity or a component with no `*State`
 *   schema drops the op.
 * - Validates the value: whole-component op against the whole `*State` schema,
 *   partial op against the `State_Field_Schema` at the sub-path. A non-conforming
 *   value drops the op.
 *
 * The `contracts` are threaded in (never imported), so the validator stays
 * decoupled from any concrete contract package.
 */
export function validateInboundOp(
  op: InboundUpdateDataModelOp,
  registry: NodeIdentityRegistry,
  contracts: ContractsSchema
): InTransitDecision {
  if (op.path === ROOT_POINTER) {
    return validateRootOp(op, registry, contracts);
  }
  const presentNodeIds = registry.get(op.surfaceId)?.keys() ?? [];
  const resolution = resolveOperation({path: op.path}, presentNodeIds);
  if (!resolution.resolved) {
    return {kind: 'drop', reason: 'unresolved-path'};
  }

  const discriminant = registry.get(op.surfaceId)?.get(resolution.nodeId);
  if (discriminant === undefined) {
    return {kind: 'drop', reason: 'unknown-node-identity'};
  }

  const stateSchema = findComponentContract(discriminant, contracts);
  if (!stateSchema) {
    return {kind: 'drop', reason: 'no-state-schema'};
  }

  const schema: ParsableSchema | undefined = resolution.wholeComponent
    ? stateSchema
    : stateFieldSchema(stateSchema, subPathSegments(op.path, resolution.nodeId));

  // A sub-path that addresses no declared field has no State_Field_Schema; drop
  // rather than validate against a reconstructed or merged whole state.
  if (!schema) {
    return {kind: 'drop', reason: 'invalid-value'};
  }

  // A2-UI 1.0 requires `value`: an op without one is invalid, not a deletion.
  if (op.value === undefined) {
    return {kind: 'drop', reason: 'invalid-value'};
  }
  // A2-UI 1.0 deletes the key at `path` when `value` is null: nothing to validate.
  if (op.value === null) {
    return {kind: 'forward', path: op.path, value: DELETED_VALUE};
  }

  const result = schema.safeParse(op.value);
  if (!result.success) {
    const tolerated = parseWithoutUndeclaredAnalyticsRefs(schema, op.value, result.error.issues);
    return tolerated
      ? {kind: 'forward', path: op.path, value: tolerated.data}
      : {kind: 'drop', reason: 'invalid-value'};
  }
  return {kind: 'forward', path: op.path, value: result.data};
}

/** The JSON Pointer of a surface's whole data model. */
const ROOT_POINTER = '';

/** The one top-level key of a surface's data model: the state of its nodes, by node id. */
const STATE_KEY = 'state';

/**
 * Validates an op that replaces a surface's whole data model. A null value deletes the whole
 * model. Any other value must be an object, and only its `state` is validated and kept: the
 * renderer reads what sits beside it, such as the `isLoading` flag, and the session reads that flag
 * from the activities. A value without `state` leaves the surface no node state, as it leaves the
 * renderer none. Otherwise `state` must be an object, and the state of each node under it must be
 * the whole state its contract accepts, for a node the surface holds. Any failure drops the whole
 * op: the model is never partly replaced.
 */
function validateRootOp(
  op: InboundUpdateDataModelOp,
  registry: NodeIdentityRegistry,
  contracts: ContractsSchema
): InTransitDecision {
  const nodes = registry.get(op.surfaceId);
  if (!nodes) {
    return {kind: 'drop', reason: 'unresolved-path'};
  }
  if (op.value === null) {
    return {kind: 'forward', path: ROOT_POINTER, value: DELETED_VALUE};
  }
  if (!isRecord(op.value)) {
    return {kind: 'drop', reason: 'invalid-value'};
  }
  const nodeStates = Object.hasOwn(op.value, STATE_KEY) ? op.value[STATE_KEY] : {};
  if (!isRecord(nodeStates)) {
    return {kind: 'drop', reason: 'invalid-value'};
  }

  const validated: Record<string, unknown> = {};
  for (const [nodeId, nodeState] of Object.entries(nodeStates)) {
    const result = validateNodeState(nodes, nodeId, nodeState, contracts);
    if (!result.valid) {
      return {kind: 'drop', reason: result.reason};
    }
    setOwn(validated, nodeId, result.data);
  }
  return {kind: 'forward', path: ROOT_POINTER, value: {[STATE_KEY]: validated}};
}

/**
 * Validates the inline `dataModel` of a `createSurface`, the surface's initial data model, and
 * returns what of it the session keeps: `{state: {...}}` with the state of each node that its
 * contract accepts as a whole, for a node the surface holds. Unlike a later replacement, a node
 * state that fails is left out on its own, as a separate `updateDataModel` for that node would be,
 * and so is anything beside `state`. Returns `undefined` when the surface is unknown or the
 * `dataModel` holds no `state` object.
 */
export function validateInlineDataModel(
  surfaceId: string,
  dataModel: unknown,
  registry: NodeIdentityRegistry,
  contracts: ContractsSchema
): {readonly state: Record<string, unknown>} | undefined {
  const nodes = registry.get(surfaceId);
  const nodeStates = isRecord(dataModel) ? dataModel[STATE_KEY] : undefined;
  if (!nodes || !isRecord(nodeStates)) {
    return undefined;
  }
  const validated: Record<string, unknown> = {};
  for (const [nodeId, nodeState] of Object.entries(nodeStates)) {
    const result = validateNodeState(nodes, nodeId, nodeState, contracts);
    if (result.valid) {
      setOwn(validated, nodeId, result.data);
    }
  }
  return {[STATE_KEY]: validated};
}

/**
 * Sets `key` as an own property of `target`, even when it is `__proto__`, which plain assignment
 * would pass to the prototype setter instead.
 */
function setOwn(target: Record<string, unknown>, key: string, value: unknown): void {
  Object.defineProperty(target, key, {value, enumerable: true, writable: true, configurable: true});
}

/** Validates the whole state of one node of a surface against its component's contract. */
function validateNodeState(
  nodes: ReadonlyMap<string, string>,
  nodeId: string,
  nodeState: unknown,
  contracts: ContractsSchema
):
  | {readonly valid: true; readonly data: unknown}
  | {readonly valid: false; readonly reason: InTransitDropReason} {
  const discriminant = nodes.get(nodeId);
  if (discriminant === undefined) {
    return {valid: false, reason: 'unknown-node-identity'};
  }
  const stateSchema = findComponentContract(discriminant, contracts);
  if (!stateSchema) {
    return {valid: false, reason: 'no-state-schema'};
  }
  const result = stateSchema.safeParse(nodeState);
  if (result.success) {
    return {valid: true, data: result.data};
  }
  const tolerated = parseWithoutUndeclaredAnalyticsRefs(
    stateSchema,
    nodeState,
    result.error.issues
  );
  return tolerated ? {valid: true, data: tolerated.data} : {valid: false, reason: 'invalid-value'};
}

/**
 * Reads the JSON Pointer an `updateDataModel` op writes at, or `undefined` when it has no valid
 * one. A2-UI 1.0 makes `path` optional and reads a missing `path`, like `"/"`, as the whole data
 * model, so both read as the root pointer `""` (under RFC 6901 `"/"` would be the key `""`).
 */
function readOpPath(path: unknown): string | undefined {
  if (path === undefined || path === '/') {
    return ROOT_POINTER;
  }
  return typeof path === 'string' ? path : undefined;
}

/**
 * Splits the JSON Pointer segments of a partial op that lie BENEATH
 * `statePath(nodeId)`. For `path = statePath(id) + "/" + a + "/" + b` this
 * yields `[a, b]`. Segments are RFC 6901-unescaped (`~1` → `/`, `~0` → `~`).
 */
function subPathSegments(path: string, nodeId: string): string[] {
  const root = statePath(nodeId);
  const remainder = path.slice(root.length); // begins with "/"
  // RFC 6901: an empty token is the key "", not a separator to skip.
  return remainder.split('/').slice(1).map(jsonPointerUnescape);
}

function jsonPointerUnescape(segment: string): string {
  return segment.replace(/~1/g, '/').replace(/~0/g, '~');
}

/**
 * Reads the `updateDataModel` ops carried by a single A2-UI `messages[]` list.
 * Each op message has the shape `{ updateDataModel: { surfaceId, path?, value } }`; an op
 * without a `path`, or at `"/"`, writes at the root pointer `""`. Messages that are not
 * well-formed `updateDataModel` ops are skipped.
 */
export function readUpdateDataModelOps(messages: readonly unknown[]): InboundUpdateDataModelOp[] {
  const ops: InboundUpdateDataModelOp[] = [];
  for (const message of messages) {
    if (!isRecord(message)) {
      continue;
    }
    const op = message['updateDataModel'];
    if (!isRecord(op)) {
      continue;
    }
    const surfaceId = op['surfaceId'];
    const path = readOpPath(op['path']);
    if (typeof surfaceId !== 'string' || path === undefined) {
      continue;
    }
    ops.push({surfaceId, path, value: op['value']});
  }
  return ops;
}
