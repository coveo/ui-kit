import fc from 'fast-check';
import {describe, expect, it} from 'vitest';
import {z} from 'zod/v4';
import type {ContractsSchema, ParsableSchema} from './contracts.js';
import {
  DELETED_VALUE,
  deriveNodeIdentityRegistry,
  readUpdateDataModelOps,
  registerNodeIdentities,
  validateInboundOp,
  validateInlineDataModel,
  type InTransitDecision,
  type NodeIdentityRegistry,
} from './in-transit-validation.js';
import {
  EMPTY_UNRECORDED_STATE,
  acceptUnrecordedWrites,
  applyInboundOps,
  applyUnrecordedWrites,
  overlayUnrecordedState,
  releaseUnrecordedState,
} from './session-state.js';
import type {A2uiState, Activity} from './types.js';

/**
 * The executable specification of the session's component state.
 *
 * The rules come from:
 *
 * - ADR-016 and the architecture's "Validation" section: an inbound `updateDataModel` op is
 *   validated in transit against the injected contract; a whole-component op (`/state/<id>`)
 *   against the component's `*State`, a partial op against the field at its path; an op at the
 *   root keeps only `state`, all of it valid or none; any other path (an undeclared one, such as
 *   `/isLoading`, `/state/<unknown id>` or `/state/<id>/constructor`) is dropped, and so is a
 *   value the contract refuses. A `createSurface`'s inline `dataModel` starts the state, leaving
 *   out a failing node on its own. A null value deletes, as A2-UI 1.0 specifies.
 * - The `deriveNodeIdentityRegistry` TSDoc: `createSurface` replaces a surface's node identities,
 *   `updateComponents` merges into them, `deleteSurface` removes them.
 * - The `applyInboundOps` TSDoc (ADR-018): batching messages into one snapshot or splitting them
 *   across several gives the same state, and nothing forwarded returns the same state.
 * - ADR-020: the writes of an unrecorded (concurrent) answer sit in a layer above the recorded
 *   state, and the session reads as the renderer does, applying every write in arrival order.
 *
 * The oracle for "as the renderer does" is a small A2-UI 1.0 data-model writer written here.
 */

const NUM_RUNS = 200;
const SURFACE_KIND = 'a2ui-surface';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/* ------------------------------------------------------------------------------------------------
 * The injected contract
 * --------------------------------------------------------------------------------------------- */

const PaginationState = z.strictObject({
  page: z.number().int().min(0),
  pageSize: z.number().int().min(1),
});
const FacetOptions = z.strictObject({sort: z.enum(['asc', 'desc']), limit: z.number().int()});
const FacetState = z.strictObject({options: FacetOptions.optional(), values: z.array(z.string())});
/** Field names that need RFC 6901 escaping in a JSON Pointer. */
const OddState = z.strictObject({'a/b': z.string(), 'c~d': z.string()}).partial();

const contracts = z.discriminatedUnion('component', [
  z.strictObject({component: z.literal('Pagination'), state: PaginationState.optional()}),
  z.strictObject({component: z.literal('Facet'), state: FacetState}),
  z.strictObject({component: z.literal('Odd'), state: OddState.optional()}),
  z.strictObject({component: z.literal('Text')}),
]) as unknown as ContractsSchema;

/** Each component's `*State`, and the schema at each declared field path beneath it. */
const STATE: Record<string, {whole: ParsableSchema; fields: Record<string, ParsableSchema>}> = {
  Pagination: {
    whole: PaginationState,
    fields: {'/page': PaginationState.shape.page, '/pageSize': PaginationState.shape.pageSize},
  },
  Facet: {
    whole: FacetState,
    fields: {
      '/options': FacetState.shape.options,
      '/options/sort': FacetOptions.shape.sort,
      '/options/limit': FacetOptions.shape.limit,
      '/values': FacetState.shape.values,
    },
  },
  Odd: {
    whole: OddState,
    fields: {'/a~1b': OddState.shape['a/b'], '/c~0d': OddState.shape['c~d']},
  },
};

/** The nodes a surface may hold: its root (no contract), three stateful ones, a stateless one. */
const NODES: Record<string, string> = {
  root: 'Card',
  pager: 'Pagination',
  facet: 'Facet',
  odd: 'Odd',
  text: 'Text',
};

/* ------------------------------------------------------------------------------------------------
 * Generators
 * --------------------------------------------------------------------------------------------- */

/** fast-check builds records without a prototype; the session reads plain JSON objects. */
const plain = <T>(arbitrary: fc.Arbitrary<T>): fc.Arbitrary<T> =>
  arbitrary.map((value) => structuredClone(value));

const surfaceId = fc.constantFrom('s1', 's2');
const junk = fc.oneof(
  fc.constant(null),
  fc.integer({min: -1, max: 3}),
  fc.constantFrom('', 'x'),
  fc.constant([]),
  fc.constant({})
);

const node = fc.oneof(
  {
    weight: 6,
    arbitrary: fc
      .constantFrom(...Object.entries(NODES))
      .map(([id, component]) => ({id, component})),
  },
  {
    weight: 1,
    arbitrary: fc.constantFrom({id: '', component: 'Pagination'}, {id: 'pager', component: ''}),
  },
  {
    weight: 1,
    arbitrary: fc.constantFrom({id: 7, component: 'Pagination'}, {id: 'pager', component: 7}),
  },
  {weight: 1, arbitrary: junk}
);
const components = fc.array(node, {maxLength: 4});

const pagerValue = fc.oneof(
  fc.record({page: fc.integer({min: -1, max: 3}), pageSize: fc.integer({min: 0, max: 3})}),
  fc.record({page: fc.integer({min: 0, max: 3})})
);
const optionsValue = fc.record(
  {
    sort: fc.constantFrom('asc', 'desc', 'up'),
    limit: fc.oneof(fc.integer({min: 0, max: 9}), fc.constant(1.5)),
  },
  {requiredKeys: []}
);
const facetValue = fc.record(
  {
    options: optionsValue,
    values: fc.oneof(fc.array(fc.constantFrom('a', 'b'), {maxLength: 2}), fc.constant([1])),
  },
  {requiredKeys: []}
);
const oddValue = fc.record(
  {'a/b': fc.constantFrom('x', 'y'), 'c~d': fc.oneof(fc.constant('z'), fc.integer())},
  {requiredKeys: []}
);
const nodeValue = fc.oneof(pagerValue, facetValue, oddValue, junk);
const nodeStates = fc.dictionary(
  fc.constantFrom(...Object.keys(NODES), 'ghost', 'constructor'),
  nodeValue,
  {maxKeys: 3}
);
const leafValue = fc.oneof(
  fc.integer({min: -1, max: 5}),
  fc.constantFrom('asc', 'desc', 'x', 'y'),
  fc.constant(1.5),
  fc.array(fc.constantFrom('a', 'b'), {maxLength: 2}),
  optionsValue,
  pagerValue,
  facetValue,
  oddValue
);
const rootValue = fc.oneof(
  fc.record({state: nodeStates, isLoading: fc.boolean()}, {requiredKeys: ['state']}),
  fc.record({state: junk}),
  fc.record({isLoading: fc.boolean()})
);

/** Paths: whole model, nodes, declared and undeclared fields, other namespaces, escapes. */
const pathFor = (nodeId: string) =>
  fc.constantFrom(
    `/state/${nodeId}`,
    `/state/${nodeId}/page`,
    `/state/${nodeId}/pageSize`,
    `/state/${nodeId}/options`,
    `/state/${nodeId}/options/sort`,
    `/state/${nodeId}/options/limit`,
    `/state/${nodeId}/options/nope/deeper`,
    `/state/${nodeId}/values`,
    `/state/${nodeId}/values/0`,
    `/state/${nodeId}/a~1b`,
    `/state/${nodeId}/c~0d`,
    `/state/${nodeId}/constructor`,
    `/state/${nodeId}/page/deeper`,
    `/state/${nodeId}/`
  );
const opPath = fc.oneof(
  {weight: 8, arbitrary: fc.constantFrom(...Object.keys(NODES), 'ghost').chain(pathFor)},
  {weight: 2, arbitrary: fc.constantFrom(undefined, '', '/')},
  {
    weight: 2,
    arbitrary: fc.constantFrom(
      '/isLoading',
      '/state',
      '/state/',
      '/statex/pager',
      '/state/pagerx',
      'state/pager',
      '/state/__proto__'
    ),
  },
  {weight: 1, arbitrary: fc.constant(5)}
);
const opValue = (path: unknown) =>
  path === undefined || path === '' || path === '/'
    ? fc.oneof(
        {weight: 4, arbitrary: rootValue},
        {weight: 1, arbitrary: fc.constantFrom(null, undefined, 3)}
      )
    : fc.oneof(
        {weight: 6, arbitrary: leafValue},
        {weight: 2, arbitrary: fc.constantFrom(null, undefined)}
      );

const updateDataModel = fc
  .tuple(
    fc.oneof({weight: 6, arbitrary: surfaceId}, {weight: 1, arbitrary: fc.constant(7)}),
    opPath
  )
  .chain(([id, path]) =>
    opValue(path).map((value) => ({
      updateDataModel: {
        surfaceId: id,
        ...(path === undefined ? {} : {path}),
        ...(value === undefined ? {} : {value}),
      },
    }))
  );
const createSurface = fc
  .record(
    {
      surfaceId: fc.oneof(
        {weight: 6, arbitrary: surfaceId},
        {weight: 1, arbitrary: fc.constantFrom('', 7)}
      ),
      components: fc.oneof({weight: 6, arbitrary: components}, {weight: 1, arbitrary: junk}),
      dataModel: fc.oneof(
        fc.record({state: nodeStates, isLoading: fc.boolean()}, {requiredKeys: []}),
        junk
      ),
    },
    {requiredKeys: ['surfaceId']}
  )
  .map((body) => ({createSurface: body}));
const updateComponents = fc
  .record({
    surfaceId: fc.oneof(
      {weight: 6, arbitrary: surfaceId},
      {weight: 1, arbitrary: fc.constantFrom('', 7)}
    ),
    components: fc.oneof({weight: 6, arbitrary: components}, {weight: 1, arbitrary: junk}),
  })
  .map((body) => ({updateComponents: body}));
const deleteSurface = fc
  .record({
    surfaceId: fc.oneof(
      {weight: 6, arbitrary: surfaceId},
      {weight: 1, arbitrary: fc.constantFrom('', 7)}
    ),
  })
  .map((body) => ({deleteSurface: body}));
const singleOperation = fc.oneof(
  {weight: 3, arbitrary: createSurface},
  {weight: 3, arbitrary: updateComponents},
  {weight: 1, arbitrary: deleteSurface},
  {weight: 8, arbitrary: updateDataModel}
);
/** Writes the contract accepts on the full surfaces, deletions included, at every depth. */
const acceptedWrite: fc.Arbitrary<Record<string, unknown>> = fc
  .tuple(
    surfaceId,
    fc.oneof(
      fc.tuple(
        fc.constant('/state/pager'),
        fc.record({page: fc.integer({min: 0, max: 2}), pageSize: fc.integer({min: 1, max: 2})})
      ),
      fc.tuple(
        fc.constantFrom('/state/pager/page', '/state/pager/pageSize'),
        fc.integer({min: 1, max: 3})
      ),
      fc.tuple(fc.constant('/state/facet'), fc.record({values: fc.constant(['a'])})),
      fc.tuple(
        fc.constant('/state/facet/options'),
        fc.record({sort: fc.constantFrom('asc', 'desc'), limit: fc.integer({min: 0, max: 2})})
      ),
      fc.tuple(fc.constant('/state/facet/options/sort'), fc.constantFrom('asc', 'desc')),
      fc.tuple(fc.constant('/state/facet/options/limit'), fc.integer({min: 0, max: 2})),
      fc.tuple(fc.constant('/state/facet/values'), fc.constant(['b'])),
      fc.tuple(fc.constantFrom('/state/odd/a~1b', '/state/odd/c~0d'), fc.constantFrom('x', 'y'))
    ),
    fc.boolean()
  )
  .map(([id, [path, value], deletes]) => ({
    updateDataModel: {surfaceId: id, path, value: deletes ? null : value},
  }));
/** A2-UI sends one operation per message; a message holding two is malformed but must not break. */
const message: fc.Arbitrary<unknown> = fc.oneof(
  {weight: 12, arbitrary: singleOperation},
  {weight: 4, arbitrary: acceptedWrite},
  {
    weight: 1,
    arbitrary: fc.tuple(singleOperation, singleOperation).map(([a, b]) => ({...a, ...b})),
  },
  {weight: 1, arbitrary: fc.tuple(acceptedWrite, singleOperation).map(([a, b]) => ({...b, ...a}))},
  {
    weight: 1,
    arbitrary: fc.oneof(
      junk,
      fc.constant({deleteSurface: null}),
      fc.constant({createSurface: 'x', updateComponents: {surfaceId: 's1', components: []}})
    ),
  }
);
const messages: fc.Arbitrary<unknown[]> = plain(fc.array(message, {maxLength: 8}));
const wellFormedMessages: fc.Arbitrary<unknown[]> = plain(
  fc.array(fc.oneof(singleOperation, acceptedWrite), {maxLength: 8})
);
const OPERATIONS = ['createSurface', 'updateComponents', 'deleteSurface', 'updateDataModel'];
const holdsOneOperation = (raw: unknown) =>
  !isRecord(raw) || OPERATIONS.filter((key) => key in raw).length <= 1;

const activityOf = (payload: Record<string, unknown>, kind = SURFACE_KIND): Activity => ({
  id: 'a',
  kind,
  replace: false,
  payload,
});
/** Earlier runs' activities: mostly surface snapshots, some of another kind or without messages. */
const activities = plain(
  fc.array(
    fc.oneof(
      {weight: 6, arbitrary: messages.map((list) => activityOf({messages: list}))},
      {weight: 1, arbitrary: messages.map((list) => activityOf({messages: list}, 'other'))},
      {weight: 1, arbitrary: junk.map((value) => activityOf({messages: value}))}
    ),
    {maxLength: 3}
  )
);
/** A setup that creates both surfaces with every node, so later writes have something to reach. */
const fullSurfaces: Activity = activityOf({
  messages: ['s1', 's2'].map((id) => ({
    createSurface: {
      surfaceId: id,
      components: Object.entries(NODES).map(([nodeId, component]) => ({id: nodeId, component})),
    },
  })),
});
const history = fc.oneof(
  activities,
  activities.map((list) => [fullSurfaces, ...list])
);

/* ------------------------------------------------------------------------------------------------
 * Oracles written from the rules
 * --------------------------------------------------------------------------------------------- */

/** The node identities of each surface, replayed from the registry's TSDoc. */
function specRegistry(list: readonly Activity[]): Map<string, Map<string, string>> {
  const registry = new Map<string, Map<string, string>>();
  for (const activity of list) {
    const payloadMessages =
      activity.kind === SURFACE_KIND ? activity.payload['messages'] : undefined;
    for (const raw of Array.isArray(payloadMessages) ? payloadMessages : []) {
      specRegister(registry, raw);
    }
  }
  return registry;
}

function specRegister(registry: Map<string, Map<string, string>>, raw: unknown): void {
  if (!isRecord(raw)) {
    return;
  }
  if (isRecord(raw['deleteSurface'])) {
    const id = raw['deleteSurface']['surfaceId'];
    if (typeof id === 'string') {
      registry.delete(id);
    }
    return;
  }
  const creates = raw['createSurface'] !== undefined && raw['createSurface'] !== null;
  const envelope = creates ? raw['createSurface'] : raw['updateComponents'];
  if (!isRecord(envelope)) {
    return;
  }
  const id = envelope['surfaceId'];
  const list = creates && envelope['components'] === undefined ? [] : envelope['components'];
  if (typeof id !== 'string' || id === '' || !Array.isArray(list)) {
    return;
  }
  const nodes = creates
    ? new Map<string, string>()
    : (registry.get(id) ?? new Map<string, string>());
  for (const entry of list) {
    if (
      isRecord(entry) &&
      typeof entry['id'] === 'string' &&
      entry['id'] !== '' &&
      typeof entry['component'] === 'string' &&
      entry['component'] !== ''
    ) {
      nodes.set(entry['id'], entry['component']);
    }
  }
  registry.set(id, nodes);
}

const unescape = (token: string) => token.replace(/~1/g, '/').replace(/~0/g, '~');

/** The in-transit decision the "Validation" rules give for an op. */
function specDecision(
  op: {surfaceId: string; path: string; value: unknown},
  registry: NodeIdentityRegistry
): InTransitDecision {
  const nodes = registry.get(op.surfaceId);
  if (op.path === '') {
    if (!nodes) {
      return {kind: 'drop', reason: 'unresolved-path'};
    }
    if (op.value === null) {
      return {kind: 'forward', path: '', value: DELETED_VALUE};
    }
    if (!isRecord(op.value)) {
      return {kind: 'drop', reason: 'invalid-value'};
    }
    const states = Object.hasOwn(op.value, 'state') ? op.value['state'] : {};
    if (!isRecord(states)) {
      return {kind: 'drop', reason: 'invalid-value'};
    }
    const kept: [string, unknown][] = [];
    for (const [nodeId, state] of Object.entries(states)) {
      const component = nodes.get(nodeId);
      if (component === undefined) {
        return {kind: 'drop', reason: 'unknown-node-identity'};
      }
      const schema = STATE[component]?.whole;
      if (!schema) {
        return {kind: 'drop', reason: 'no-state-schema'};
      }
      const parsed = schema.safeParse(state);
      if (!parsed.success) {
        return {kind: 'drop', reason: 'invalid-value'};
      }
      kept.push([nodeId, parsed.data]);
    }
    return {kind: 'forward', path: '', value: {state: Object.fromEntries(kept)}};
  }
  const match = /^\/state\/([^/]+)(\/.*)?$/.exec(op.path);
  const nodeId = match ? unescape(match[1]) : undefined;
  if (!nodes || nodeId === undefined || !nodes.has(nodeId)) {
    return {kind: 'drop', reason: 'unresolved-path'};
  }
  const contract = STATE[nodes.get(nodeId)!];
  if (!contract) {
    return {kind: 'drop', reason: 'no-state-schema'};
  }
  const schema = match![2] === undefined ? contract.whole : contract.fields[match![2]];
  if (!schema || op.value === undefined) {
    return {kind: 'drop', reason: 'invalid-value'};
  }
  if (op.value === null) {
    return {kind: 'forward', path: op.path, value: DELETED_VALUE};
  }
  const parsed = schema.safeParse(op.value);
  return parsed.success
    ? {kind: 'forward', path: op.path, value: parsed.data}
    : {kind: 'drop', reason: 'invalid-value'};
}

/**
 * An A2-UI 1.0 data-model write, as the renderer applies it: the root pointer replaces the model
 * with an object (or empties it for a deletion), a write creates its missing parents, replacing a
 * parent that is no object, and a deletion removes the key when its parents exist.
 */
function renderWrite(model: A2uiState, path: string, value: unknown): A2uiState {
  const deletes = value === DELETED_VALUE;
  if (path === '') {
    return deletes ? {} : isRecord(value) ? (value as A2uiState) : model;
  }
  const tokens = path.split('/').slice(1).map(unescape);
  const root = structuredClone(model) as Record<string, unknown>;
  let cursor = root;
  for (const token of tokens.slice(0, -1)) {
    if (!isRecord(cursor[token]) || !Object.hasOwn(cursor, token)) {
      if (deletes) {
        return model;
      }
      cursor[token] = {};
    }
    cursor = cursor[token] as Record<string, unknown>;
  }
  const last = tokens[tokens.length - 1];
  if (deletes) {
    delete cursor[last];
  } else {
    cursor[last] = value;
  }
  return root;
}

function renderSurfaceWrites(
  state: A2uiState,
  writes: readonly {surfaceId: string; path: string; value: unknown}[]
): A2uiState {
  let next = state;
  for (const {surfaceId: id, path, value} of writes) {
    const surface = isRecord(next[id]) ? (next[id] as A2uiState) : {};
    next = {...next, [id]: renderWrite(surface, path, value)};
  }
  return next;
}

/** Drops surfaces left as an empty object, which a write that changed nothing may leave. */
function withoutEmptySurfaces(state: A2uiState): A2uiState {
  return Object.fromEntries(
    Object.entries(state).filter(([, value]) => !isRecord(value) || Object.keys(value).length > 0)
  );
}

/** The recorded state an activity log leads to, surface snapshot by surface snapshot, as the session applies it. */
function recordedState(list: readonly Activity[]): A2uiState {
  let state: A2uiState = {};
  list.forEach((activity, index) => {
    if (activity.kind === SURFACE_KIND) {
      state = applyInboundOps(state, list.slice(0, index), activity.payload, contracts);
    }
  });
  return state;
}

/* ------------------------------------------------------------------------------------------------
 * Laws
 * --------------------------------------------------------------------------------------------- */

describe('session state laws', () => {
  describe('node identities (deriveNodeIdentityRegistry TSDoc)', () => {
    it('replaces on createSurface, merges on updateComponents, removes on deleteSurface, from surface activities only', () => {
      fc.assert(
        fc.property(activities, (list) => {
          expect(deriveNodeIdentityRegistry(list)).toStrictEqual(specRegistry(list));
        }),
        {numRuns: NUM_RUNS}
      );
    });

    it('registers one message at a time as the derivation does', () => {
      fc.assert(
        fc.property(activities, messages, (list, more) => {
          const registry = deriveNodeIdentityRegistry(list);
          for (const raw of more) {
            registerNodeIdentities(registry, raw);
          }
          expect(registry).toStrictEqual(
            deriveNodeIdentityRegistry([...list, activityOf({messages: more})])
          );
        }),
        {numRuns: NUM_RUNS}
      );
    });
  });

  describe('reading ops (readUpdateDataModelOps TSDoc)', () => {
    it('reads one op per well-formed updateDataModel, a missing path or "/" as the root ""', () => {
      fc.assert(
        fc.property(messages, (list) => {
          const expected = list.flatMap((raw) => {
            const op = isRecord(raw) ? raw['updateDataModel'] : undefined;
            if (!isRecord(op) || typeof op['surfaceId'] !== 'string') {
              return [];
            }
            const path = op['path'] === undefined || op['path'] === '/' ? '' : op['path'];
            return typeof path === 'string'
              ? [{surfaceId: op['surfaceId'], path, value: op['value']}]
              : [];
          });
          expect(readUpdateDataModelOps(list)).toStrictEqual(expected);
        }),
        {numRuns: NUM_RUNS}
      );
    });
  });

  describe('in-transit validation (ADR-016; "undeclared paths drop")', () => {
    it('forwards exactly the ops the contract accepts at a declared path, and drops the rest', () => {
      fc.assert(
        fc.property(history, messages, (list, more) => {
          const registry = deriveNodeIdentityRegistry(list);
          for (const op of readUpdateDataModelOps(more)) {
            expect(validateInboundOp(op, registry, contracts)).toStrictEqual(
              specDecision(op, registry)
            );
          }
        }),
        {numRuns: NUM_RUNS}
      );
    });

    it('starts a created surface from the node states its contracts accept, each on its own', () => {
      fc.assert(
        fc.property(
          history,
          surfaceId,
          fc.oneof(
            fc.record({state: nodeStates, isLoading: fc.boolean()}, {requiredKeys: []}),
            junk
          ),
          (list, id, model) => {
            const registry = deriveNodeIdentityRegistry(list);
            const nodes = registry.get(id);
            const states = isRecord(model) ? model['state'] : undefined;
            const expected =
              nodes && isRecord(states)
                ? {
                    state: Object.fromEntries(
                      Object.entries(states).flatMap(([nodeId, state]) => {
                        const parsed = STATE[nodes.get(nodeId) ?? '']?.whole.safeParse(state);
                        return parsed?.success ? [[nodeId, parsed.data]] : [];
                      })
                    ),
                  }
                : undefined;
            expect(
              validateInlineDataModel(id, structuredClone(model), registry, contracts)
            ).toStrictEqual(expected);
          }
        ),
        {numRuns: NUM_RUNS}
      );
    });
  });

  describe('recorded state (applyInboundOps TSDoc, ADR-018)', () => {
    it('gives the same state whether the messages arrive in one snapshot or one by one', () => {
      fc.assert(
        fc.property(history, messages, (list, more) => {
          const before = recordedState(list);
          const batched = applyInboundOps(before, list, {messages: more}, contracts);
          let split = before;
          const log = [...list];
          for (const raw of more) {
            split = applyInboundOps(split, log, {messages: [raw]}, contracts);
            log.push(activityOf({messages: [raw]}));
          }
          expect(split).toStrictEqual(batched);
        }),
        {numRuns: NUM_RUNS}
      );
    });

    // Only for messages that hold one operation, as A2-UI requires: the registry reads a malformed
    // message holding both a deleteSurface and a createSurface as the deletion, the state as the
    // creation. The session filters such messages out before either reads them.
    it('holds only node states under "state", for surfaces and nodes the registry knows', () => {
      fc.assert(
        fc.property(history, wellFormedMessages, (list, more) => {
          const log = [...list, activityOf({messages: more})];
          fc.pre(
            log.every(
              ({payload}) =>
                !Array.isArray(payload['messages']) || payload['messages'].every(holdsOneOperation)
            )
          );
          const state = recordedState(log);
          const registry = deriveNodeIdentityRegistry(log);
          for (const [id, surface] of Object.entries(state)) {
            expect(registry.has(id)).toBe(true);
            expect(Object.keys(surface as object).every((key) => key === 'state')).toBe(true);
            const nodeStates = (surface as {state?: object}).state ?? {};
            expect(Object.keys(nodeStates).every((nodeId) => registry.get(id)!.has(nodeId))).toBe(
              true
            );
          }
        }),
        {numRuns: NUM_RUNS}
      );
    });

    it('returns the same state when a snapshot forwards nothing and ends no stored surface', () => {
      fc.assert(
        fc.property(history, messages, (list, more) => {
          const state = recordedState(list);
          const registry = deriveNodeIdentityRegistry(list);
          // A message changes the state when it ends a stored surface, starts one from an inline
          // data model, or forwards an op; ending a surface that has no state changes nothing.
          const stored = new Set(Object.keys(state));
          const changes = more.some((raw) => {
            if (!isRecord(raw)) {
              return false;
            }
            registerNodeIdentities(registry, raw);
            const operation = raw['createSurface'] ?? raw['deleteSurface'];
            if (isRecord(operation) && typeof operation['surfaceId'] === 'string') {
              const id = operation['surfaceId'];
              const model = isRecord(raw['createSurface'])
                ? raw['createSurface']['dataModel']
                : undefined;
              return (
                stored.has(id) ||
                validateInlineDataModel(id, model, registry, contracts) !== undefined
              );
            }
            return readUpdateDataModelOps([raw]).some(
              (op) => validateInboundOp(op, registry, contracts).kind === 'forward'
            );
          });
          fc.pre(!changes);
          expect(applyInboundOps(state, list, {messages: more}, contracts)).toBe(state);
        }),
        {numRuns: NUM_RUNS}
      );
    });

    it('changes nothing without a contract or a message list', () => {
      fc.assert(
        fc.property(history, messages, junk, (list, more, notMessages) => {
          const state = recordedState(list);
          expect(applyInboundOps(state, list, {messages: more}, undefined)).toBe(state);
          expect(applyInboundOps(state, list, {messages: notMessages}, contracts)).toBe(state);
        }),
        {numRuns: NUM_RUNS}
      );
    });

    it('writes each forwarded op as the renderer would', () => {
      const ops: fc.Arbitrary<unknown[]> = plain(
        fc.array(fc.oneof(updateDataModel, acceptedWrite), {maxLength: 6})
      );
      fc.assert(
        fc.property(history, ops, (list, more) => {
          const state = recordedState(list);
          const registry = deriveNodeIdentityRegistry(list);
          const writes = readUpdateDataModelOps(more).flatMap((op) => {
            const decision = validateInboundOp(op, registry, contracts);
            return decision.kind === 'forward'
              ? [{surfaceId: op.surfaceId, path: decision.path, value: decision.value}]
              : [];
          });
          expect(
            withoutEmptySurfaces(applyInboundOps(state, list, {messages: more}, contracts))
          ).toStrictEqual(withoutEmptySurfaces(renderSurfaceWrites(state, writes)));
        }),
        {numRuns: NUM_RUNS}
      );
    });
  });

  describe('unrecorded writes (ADR-020: read as the renderer applies every write in order)', () => {
    /** Unrecorded answers: mostly accepted writes, with refused writes and other messages mixed in. */
    const answers = plain(
      fc.array(
        fc.array(
          fc.oneof(
            {weight: 6, arbitrary: acceptedWrite},
            {weight: 2, arbitrary: updateDataModel},
            {weight: 1, arbitrary: message}
          ),
          {maxLength: 4}
        ),
        {maxLength: 3}
      )
    );
    /** A recorded snapshot: accepted writes, root writes, surface lifecycle and anything else. */
    const recordedMessages = plain(
      fc.array(fc.oneof({weight: 4, arbitrary: acceptedWrite}, {weight: 3, arbitrary: message}), {
        maxLength: 4,
      })
    );
    const withSurfaces = activities.map((list) => [fullSurfaces, ...list]);

    it('accepts exactly the node writes its contract accepts, and leaves out every other message', () => {
      fc.assert(
        fc.property(
          withSurfaces,
          answers.map((list) => list.flat()),
          (list, answer) => {
            const registry = deriveNodeIdentityRegistry(list);
            const expected = answer.flatMap((raw) => {
              const pure =
                isRecord(raw) &&
                Object.keys(raw).every((key) => key === 'updateDataModel' || key === 'version');
              const [op] = pure ? readUpdateDataModelOps([raw]) : [];
              const decision =
                op && op.path !== '' ? validateInboundOp(op, registry, contracts) : undefined;
              return decision?.kind === 'forward'
                ? [
                    {
                      raw,
                      write: {surfaceId: op.surfaceId, path: decision.path, value: decision.value},
                    },
                  ]
                : [];
            });
            expect(acceptUnrecordedWrites(answer, list, contracts)).toStrictEqual({
              messages: expected.map(({raw}) => raw),
              writes: expected.map(({write}) => write),
            });
          }
        ),
        {numRuns: NUM_RUNS}
      );
    });

    it('shows the recorded state with every accepted write applied on top, in order', () => {
      fc.assert(
        fc.property(withSurfaces, answers, (list, answerList) => {
          const state = recordedState(list);
          let layer = EMPTY_UNRECORDED_STATE;
          let expected = state;
          for (const answer of answerList) {
            const {writes} = acceptUnrecordedWrites(answer, list, contracts);
            layer = applyUnrecordedWrites(layer, writes);
            expected = renderSurfaceWrites(expected, writes);
          }
          expect(withoutEmptySurfaces(overlayUnrecordedState(state, layer))).toStrictEqual(
            withoutEmptySurfaces(expected)
          );
        }),
        {numRuns: NUM_RUNS}
      );
    });

    it('applies a later recorded snapshot as the renderer does: on top of what the layer shows', () => {
      fc.assert(
        fc.property(withSurfaces, answers, recordedMessages, (list, answerList, recorded) => {
          const state = recordedState(list);
          let layer = EMPTY_UNRECORDED_STATE;
          for (const answer of answerList) {
            layer = applyUnrecordedWrites(
              layer,
              acceptUnrecordedWrites(answer, list, contracts).writes
            );
          }
          const shownBefore = overlayUnrecordedState(state, layer);
          const content = {messages: recorded};
          const recordedAfter = applyInboundOps(state, list, content, contracts);
          const layerAfter = releaseUnrecordedState(layer, list, content, contracts);
          expect(
            withoutEmptySurfaces(overlayUnrecordedState(recordedAfter, layerAfter))
          ).toStrictEqual(
            withoutEmptySurfaces(applyInboundOps(shownBefore, list, content, contracts))
          );
        }),
        {numRuns: NUM_RUNS}
      );
    });

    it('keeps an empty layer as it is, and shows the recorded state through it', () => {
      fc.assert(
        fc.property(history, messages, (list, recorded) => {
          const state = recordedState(list);
          expect(applyUnrecordedWrites(EMPTY_UNRECORDED_STATE, [])).toBe(EMPTY_UNRECORDED_STATE);
          expect(
            releaseUnrecordedState(EMPTY_UNRECORDED_STATE, list, {messages: recorded}, contracts)
          ).toBe(EMPTY_UNRECORDED_STATE);
          expect(overlayUnrecordedState(state, EMPTY_UNRECORDED_STATE)).toBe(state);
        }),
        {numRuns: NUM_RUNS}
      );
    });
  });
});
