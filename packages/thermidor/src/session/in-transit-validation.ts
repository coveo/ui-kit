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
  readonly path: string;
  readonly value: unknown;
}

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
 * The template row nodes of each live surface: the nodes a template ChildList (`{componentId,
 * path}`) names. One row node draws every item of its list, so the node id alone does not tell
 * two of its actions apart; their context, read from each item, does.
 */
export function deriveTemplateRowIds(activities: readonly Activity[]): Map<string, Set<string>> {
  const rows = new Map<string, Set<string>>();
  for (const activity of activities) {
    if (activity.kind !== SURFACE_ACTIVITY_KIND) {
      continue;
    }
    const messages = activity.payload['messages'];
    if (!Array.isArray(messages)) {
      continue;
    }
    for (const message of messages) {
      if (!isRecord(message)) {
        continue;
      }
      const deleteSurface = message['deleteSurface'];
      if (isRecord(deleteSurface) && typeof deleteSurface['surfaceId'] === 'string') {
        rows.delete(deleteSurface['surfaceId']);
        continue;
      }
      const createSurface = message['createSurface'];
      const envelope = createSurface ?? message['updateComponents'];
      if (!isRecord(envelope)) {
        continue;
      }
      const surfaceId = envelope['surfaceId'];
      const components = envelope['components'];
      if (typeof surfaceId !== 'string' || !Array.isArray(components)) {
        continue;
      }
      let ids = rows.get(surfaceId);
      if (!ids || isRecord(createSurface)) {
        ids = new Set();
        rows.set(surfaceId, ids);
      }
      for (const node of components) {
        if (!isRecord(node)) {
          continue;
        }
        for (const value of Object.values(node)) {
          if (
            isRecord(value) &&
            typeof value['componentId'] === 'string' &&
            typeof value['path'] === 'string'
          ) {
            ids.add(value['componentId']);
          }
        }
      }
    }
  }
  return rows;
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
  const components = envelope['components'];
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

  const result = schema.safeParse(op.value);
  if (!result.success) {
    const tolerated = parseWithoutUndeclaredAnalyticsRefs(schema, op.value, result.error.issues);
    return tolerated
      ? {kind: 'forward', path: op.path, value: tolerated.data}
      : {kind: 'drop', reason: 'invalid-value'};
  }
  return {kind: 'forward', path: op.path, value: result.data};
}

/**
 * Splits the JSON Pointer segments of a partial op that lie BENEATH
 * `statePath(nodeId)`. For `path = statePath(id) + "/" + a + "/" + b` this
 * yields `[a, b]`. Segments are RFC 6901-unescaped (`~1` → `/`, `~0` → `~`).
 */
function subPathSegments(path: string, nodeId: string): string[] {
  const root = statePath(nodeId);
  const remainder = path.slice(root.length); // begins with "/"
  return remainder
    .split('/')
    .filter((segment) => segment.length > 0)
    .map(jsonPointerUnescape);
}

function jsonPointerUnescape(segment: string): string {
  return segment.replace(/~1/g, '/').replace(/~0/g, '~');
}

/**
 * Reads the `updateDataModel` ops carried by a single A2-UI `messages[]` list.
 * Each op message has the shape `{ updateDataModel: { surfaceId, path, value } }`.
 * Messages that are not well-formed `updateDataModel` ops are skipped.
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
    const path = op['path'];
    if (typeof surfaceId !== 'string' || typeof path !== 'string') {
      continue;
    }
    ops.push({surfaceId, path, value: op['value']});
  }
  return ops;
}
