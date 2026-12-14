import {describe, expect, it} from 'vitest';
import {z} from 'zod/v4';
import type {NormalizedStreamEvent} from '@/src/internal/api/protocol/stream-types.js';
import type {ContractsSchema} from './contracts.js';
import {createTurn, foldActivity} from './fold.js';
import {applyInboundOps} from './session-state.js';
import {
  DELETED_VALUE,
  deriveNodeIdentityRegistry,
  findComponentContract,
  readUpdateDataModelOps,
  validateInboundOp,
  validateInlineDataModel,
} from './in-transit-validation.js';
import {statePath} from './state-path.js';
import type {A2uiState, Activity} from './types.js';

/**
 * A locally-built A2-UI contract, INJECTED as test data exactly as a real
 * consumer would inject it. The core source imports no concrete contract; only
 * these tests do, to exercise the injection seam. Built with this package's own
 * Zod so the test is independent of any concrete contract package. It mirrors
 * the generated Coveo shape: a discriminated union on `component` whose members
 * carry an optional strict `state`.
 *   - Pagination: the four-integer `PaginationState` exercised whole and per-field.
 *   - Sort: identity only (resolved via updateComponents), empty optional state.
 *   - LayoutStack: a container whose `state` is an empty strict object, so any
 *     non-empty value is rejected (dropped).
 *   - CommerceSearch: the surface root.
 */
const PaginationSchema = z.strictObject({
  component: z.literal('Pagination'),
  state: z
    .strictObject({
      page: z.number().int().min(0),
      pageSize: z.number().int().min(1),
      totalEntries: z.number().int().min(0),
      totalPages: z.number().int().min(0),
    })
    .optional(),
});

const SortSchema = z.strictObject({
  component: z.literal('Sort'),
  state: z.strictObject({}).optional(),
});

const LayoutStackSchema = z.strictObject({
  component: z.literal('LayoutStack'),
  state: z.strictObject({}).optional(),
});

const CommerceSearchSchema = z.strictObject({
  component: z.literal('CommerceSearch'),
  state: z.strictObject({}).optional(),
});

const contracts = z.discriminatedUnion('component', [
  PaginationSchema,
  SortSchema,
  LayoutStackSchema,
  CommerceSearchSchema,
]) as unknown as ContractsSchema;

/**
 * Folds `events` into one turn and applies each snapshot's validated ops to the session state,
 * as the session runtime does.
 */
function foldState(events: NormalizedStreamEvent[]): A2uiState {
  let turn = createTurn('t1', {});
  let state: A2uiState = {};
  for (const event of events) {
    turn = foldActivity(turn, event);
    const content = (event as {content?: Record<string, unknown>}).content;
    if (content) {
      state = applyInboundOps(state, turn.response.activities, content, contracts);
    }
  }
  return state;
}

/**
 * Unit tests for the in-transit `updateDataModel` validation on the session
 * fold: the node-identity registry, the discriminant→`*State`
 * contract resolution, whole vs partial validation, and drop-on-invalid /
 * drop-on-missing-schema. Also asserts the fold uses the validator, forwarding
 * conforming ops into `response.state` and dropping the rest.
 */

const SURFACE_ID = 'ui-1';

const surfaceActivity = (components: unknown[]): Activity => ({
  id: 'surface-activity',
  kind: 'a2ui-surface',
  replace: false,
  payload: {
    messages: [
      {version: '1.0', createSurface: {surfaceId: SURFACE_ID, rootId: 'root', components}},
    ],
  },
});

const paginationNode = {
  id: 'pagination_2',
  component: 'Pagination',
  page: {'@path': statePath('pagination_2') + '/page'},
};

const validWholePagination = {page: 0, pageSize: 12, totalEntries: 43, totalPages: 4};

describe('deriveNodeIdentityRegistry', () => {
  it('records id -> component discriminant per surface from createSurface', () => {
    const registry = deriveNodeIdentityRegistry([surfaceActivity([paginationNode])]);

    expect(registry.get(SURFACE_ID)?.get('pagination_2')).toBe('Pagination');
  });

  it('records identity from updateComponents messages too', () => {
    const activity: Activity = {
      id: 'a',
      kind: 'a2ui-surface',
      replace: false,
      payload: {
        messages: [
          {
            updateComponents: {
              surfaceId: SURFACE_ID,
              components: [{id: 'sort_1', component: 'Sort'}],
            },
          },
        ],
      },
    };

    const registry = deriveNodeIdentityRegistry([activity]);

    expect(registry.get(SURFACE_ID)?.get('sort_1')).toBe('Sort');
  });

  it('reads the NEW top-level id/component identity, not props.componentType', () => {
    const legacyNode = {id: 'pagination_2', props: {componentType: 'commerce-pagination'}};

    const registry = deriveNodeIdentityRegistry([surfaceActivity([legacyNode])]);

    expect(registry.get(SURFACE_ID)?.has('pagination_2')).toBe(false);
  });

  it('removes a surface on deleteSurface so its identities no longer resolve', () => {
    const del: Activity = {
      id: 'a2',
      kind: 'a2ui-surface',
      replace: false,
      payload: {messages: [{deleteSurface: {surfaceId: SURFACE_ID}}]},
    };

    const registry = deriveNodeIdentityRegistry([surfaceActivity([paginationNode]), del]);

    expect(registry.has(SURFACE_ID)).toBe(false);
  });

  it('replaces (not merges) a surface identities on a createSurface recreate', () => {
    // Recreate the same surfaceId with a DIFFERENT node set: the stale node from
    // the first createSurface must not survive.
    const recreate = surfaceActivity([{id: 'sort_1', component: 'Sort'}]);

    const registry = deriveNodeIdentityRegistry([surfaceActivity([paginationNode]), recreate]);

    expect(registry.get(SURFACE_ID)?.has('pagination_2')).toBe(false);
    expect(registry.get(SURFACE_ID)?.get('sort_1')).toBe('Sort');
  });

  it('merges incremental identities on updateComponents (keeps prior nodes)', () => {
    const update: Activity = {
      id: 'a3',
      kind: 'a2ui-surface',
      replace: false,
      payload: {
        messages: [
          {
            updateComponents: {
              surfaceId: SURFACE_ID,
              components: [{id: 'sort_1', component: 'Sort'}],
            },
          },
        ],
      },
    };

    const registry = deriveNodeIdentityRegistry([surfaceActivity([paginationNode]), update]);

    expect(registry.get(SURFACE_ID)?.get('pagination_2')).toBe('Pagination');
    expect(registry.get(SURFACE_ID)?.get('sort_1')).toBe('Sort');
  });
});

describe('deriveNodeIdentityRegistry on a createSurface without components', () => {
  it('ends the identities of the surface it re-creates', () => {
    const registry = deriveNodeIdentityRegistry([
      surfaceActivity([paginationNode]),
      {
        id: 'recreate',
        kind: 'a2ui-surface',
        replace: true,
        payload: {messages: [{version: '1.0', createSurface: {surfaceId: SURFACE_ID}}]},
      },
    ]);

    expect(registry.get(SURFACE_ID)).toEqual(new Map());
  });
});

describe('findComponentContract', () => {
  it('resolves the whole *State schema by discriminant', () => {
    const schema = findComponentContract('Pagination', contracts);

    expect(schema).toBeDefined();
    expect(schema?.safeParse(validWholePagination).success).toBe(true);
  });

  it('returns undefined for an unknown discriminant', () => {
    expect(findComponentContract('NotAComponent', contracts)).toBeUndefined();
  });
});

describe('readUpdateDataModelOps', () => {
  it('extracts well-formed updateDataModel ops and skips others', () => {
    const ops = readUpdateDataModelOps([
      {updateDataModel: {surfaceId: SURFACE_ID, path: statePath('pagination_2'), value: 1}},
      {createSurface: {surfaceId: SURFACE_ID}},
      {updateDataModel: {path: statePath('pagination_2'), value: 1}},
      {updateDataModel: {surfaceId: SURFACE_ID, path: 1, value: 1}},
    ]);

    expect(ops).toEqual([{surfaceId: SURFACE_ID, path: statePath('pagination_2'), value: 1}]);
  });

  it('reads an op without a path, or at "/", as one at the root pointer ""', () => {
    const value = {state: {}};
    const ops = readUpdateDataModelOps([
      {updateDataModel: {surfaceId: SURFACE_ID, value}},
      {updateDataModel: {surfaceId: SURFACE_ID, path: '/', value}},
      {updateDataModel: {surfaceId: SURFACE_ID, path: '', value}},
    ]);

    expect(ops).toEqual([
      {surfaceId: SURFACE_ID, path: '', value},
      {surfaceId: SURFACE_ID, path: '', value},
      {surfaceId: SURFACE_ID, path: '', value},
    ]);
  });
});

describe('validateInlineDataModel', () => {
  const registry = deriveNodeIdentityRegistry([
    surfaceActivity([{id: 'root', component: 'CommerceSearch'}, paginationNode]),
  ]);

  it('keeps the state of each node its contract accepts', () => {
    const dataModel = {state: {root: {}, pagination_2: validWholePagination}};

    expect(validateInlineDataModel(SURFACE_ID, dataModel, registry, contracts)).toEqual(dataModel);
  });

  it('leaves out, on its own, a node state that fails, an unknown node and anything beside state', () => {
    const dataModel = {
      state: {root: {}, pagination_2: {page: -1}, ghost: {}},
      extra: 1,
    };

    expect(validateInlineDataModel(SURFACE_ID, dataModel, registry, contracts)).toEqual({
      state: {root: {}},
    });
  });

  it('leaves out a node state with an undeclared field', () => {
    const dataModel = {
      state: {root: {}, pagination_2: {...validWholePagination, surprise: true}},
    };

    expect(validateInlineDataModel(SURFACE_ID, dataModel, registry, contracts)).toEqual({
      state: {root: {}},
    });
  });

  it('keeps a node named __proto__ as an own key', () => {
    const protoRegistry = deriveNodeIdentityRegistry([
      surfaceActivity([{id: '__proto__', component: 'CommerceSearch'}]),
    ]);
    const dataModel = JSON.parse('{"state": {"__proto__": {}}}');

    const kept = validateInlineDataModel(SURFACE_ID, dataModel, protoRegistry, contracts);

    expect(Object.keys(kept?.state ?? {})).toEqual(['__proto__']);
    expect(Object.getPrototypeOf(kept?.state)).toBe(Object.prototype);
  });

  it('keeps nothing of a data model without a state object, or on an unknown surface', () => {
    for (const dataModel of [{}, {state: 1}, [], 'model', null]) {
      expect(validateInlineDataModel(SURFACE_ID, dataModel, registry, contracts)).toBeUndefined();
    }
    expect(validateInlineDataModel('other', {state: {}}, registry, contracts)).toBeUndefined();
  });
});

describe('validateInboundOp on the whole data model', () => {
  const registry = deriveNodeIdentityRegistry([
    surfaceActivity([{id: 'root', component: 'CommerceSearch'}, paginationNode]),
  ]);

  function validateRoot(value: unknown, surfaceId = SURFACE_ID) {
    return validateInboundOp({surfaceId, path: '', value}, registry, contracts);
  }

  it('forwards a model whose every node state its contract accepts', () => {
    const value = {state: {root: {}, pagination_2: validWholePagination}};

    expect(validateRoot(value)).toEqual({kind: 'forward', path: '', value});
  });

  it('forwards an empty state', () => {
    expect(validateRoot({state: {}})).toEqual({kind: 'forward', path: '', value: {state: {}}});
  });

  it('forwards a null value as the deletion of the whole model', () => {
    expect(validateRoot(null)).toEqual({kind: 'forward', path: '', value: DELETED_VALUE});
  });

  it('drops the whole op when one node state fails its contract', () => {
    expect(validateRoot({state: {root: {}, pagination_2: {page: 0}}})).toEqual({
      kind: 'drop',
      reason: 'invalid-value',
    });
  });

  it('drops the whole op when one node state has an undeclared field', () => {
    const value = {state: {root: {}, pagination_2: {...validWholePagination, surprise: true}}};

    expect(validateRoot(value)).toEqual({kind: 'drop', reason: 'invalid-value'});
  });

  it('drops the whole op when it names a node the surface does not hold', () => {
    expect(validateRoot({state: {pagination_2: validWholePagination, ghost: {}}})).toEqual({
      kind: 'drop',
      reason: 'unknown-node-identity',
    });
  });

  it('keeps only state when the loading flag or anything else sits beside it', () => {
    const state = {pagination_2: validWholePagination};

    expect(validateRoot({isLoading: false, state, extra: 1})).toEqual({
      kind: 'forward',
      path: '',
      value: {state},
    });
  });

  it('reads a model without state as one whose nodes hold no state', () => {
    for (const value of [{}, {isLoading: false}]) {
      expect(validateRoot(value)).toEqual({kind: 'forward', path: '', value: {state: {}}});
    }
  });

  it('keeps a node named __proto__ as an own key', () => {
    const protoRegistry = deriveNodeIdentityRegistry([
      surfaceActivity([{id: '__proto__', component: 'CommerceSearch'}]),
    ]);
    const value = JSON.parse('{"state": {"__proto__": {}}}');

    const decision = validateInboundOp(
      {surfaceId: SURFACE_ID, path: '', value},
      protoRegistry,
      contracts
    );

    expect(decision.kind).toBe('forward');
    const state = (decision as {value: {state: object}}).value.state;
    expect(Object.keys(state)).toEqual(['__proto__']);
    expect(Object.getPrototypeOf(state)).toBe(Object.prototype);
  });

  it('drops a model that is not an object, or whose state is not one', () => {
    for (const value of [undefined, {state: []}, {state: 1}, {state: null}, [], 'model']) {
      expect(validateRoot(value)).toEqual({kind: 'drop', reason: 'invalid-value'});
    }
  });

  it('drops an op on a surface it holds no nodes of, but not on one it holds', () => {
    expect(validateRoot({state: {}})).toEqual({kind: 'forward', path: '', value: {state: {}}});
    expect(validateRoot({state: {}}, 'other')).toEqual({kind: 'drop', reason: 'unresolved-path'});
    expect(validateRoot(null, 'other')).toEqual({kind: 'drop', reason: 'unresolved-path'});
  });
});

describe('validateInboundOp', () => {
  const registry = deriveNodeIdentityRegistry([surfaceActivity([paginationNode])]);

  it('forwards a conforming whole-component op', () => {
    const decision = validateInboundOp(
      {surfaceId: SURFACE_ID, path: statePath('pagination_2'), value: validWholePagination},
      registry,
      contracts
    );

    expect(decision).toEqual({
      kind: 'forward',
      path: statePath('pagination_2'),
      value: validWholePagination,
    });
  });

  it('drops a whole-component op missing a required field', () => {
    const decision = validateInboundOp(
      {surfaceId: SURFACE_ID, path: statePath('pagination_2'), value: {page: 0}},
      registry,
      contracts
    );

    expect(decision).toEqual({kind: 'drop', reason: 'invalid-value'});
  });

  it('drops a whole-component op with an undeclared field', () => {
    const decision = validateInboundOp(
      {
        surfaceId: SURFACE_ID,
        path: statePath('pagination_2'),
        value: {...validWholePagination, surprise: true},
      },
      registry,
      contracts
    );

    expect(decision).toEqual({kind: 'drop', reason: 'invalid-value'});
  });

  it('forwards a conforming partial op against the sub-schema', () => {
    const decision = validateInboundOp(
      {surfaceId: SURFACE_ID, path: statePath('pagination_2') + '/page', value: 3},
      registry,
      contracts
    );

    expect(decision).toEqual({
      kind: 'forward',
      path: statePath('pagination_2') + '/page',
      value: 3,
    });
  });

  it('drops a partial op whose value violates the sub-schema', () => {
    const decision = validateInboundOp(
      {surfaceId: SURFACE_ID, path: statePath('pagination_2') + '/page', value: 'nope'},
      registry,
      contracts
    );

    expect(decision).toEqual({kind: 'drop', reason: 'invalid-value'});
  });

  it('drops an op without a value, which A2-UI 1.0 requires, rather than deleting the key', () => {
    const decision = validateInboundOp(
      {surfaceId: SURFACE_ID, path: statePath('pagination_2') + '/page', value: undefined},
      registry,
      contracts
    );

    expect(decision).toEqual({kind: 'drop', reason: 'invalid-value'});
  });

  it('drops a partial op targeting an undeclared field', () => {
    const decision = validateInboundOp(
      {surfaceId: SURFACE_ID, path: statePath('pagination_2') + '/nonexistent', value: 1},
      registry,
      contracts
    );

    expect(decision).toEqual({kind: 'drop', reason: 'invalid-value'});
  });

  it.each(['constructor', '__proto__', 'toString'])(
    'drops a partial op targeting the inherited key %s',
    (key) => {
      const decision = validateInboundOp(
        {surfaceId: SURFACE_ID, path: `${statePath('pagination_2')}/${key}`, value: null},
        registry,
        contracts
      );

      expect(decision).toEqual({kind: 'drop', reason: 'invalid-value'});
    }
  );

  it('drops an op with an unresolved path (outside /state)', () => {
    const decision = validateInboundOp(
      {surfaceId: SURFACE_ID, path: '/elsewhere/pagination_2', value: validWholePagination},
      registry,
      contracts
    );

    expect(decision).toEqual({kind: 'drop', reason: 'unresolved-path'});
  });

  it('drops an op for an absent node id', () => {
    const decision = validateInboundOp(
      {surfaceId: SURFACE_ID, path: statePath('ghost'), value: {}},
      registry,
      contracts
    );

    expect(decision).toEqual({kind: 'drop', reason: 'unresolved-path'});
  });

  it('drops an op for a component whose contract declares no *State fields', () => {
    // LayoutStack is a container with an empty *State object; a non-empty value
    // fails the strict object, so the op is dropped (prior UI retained).
    const containerRegistry = deriveNodeIdentityRegistry([
      surfaceActivity([{id: 'layout_1', component: 'LayoutStack'}]),
    ]);

    const decision = validateInboundOp(
      {surfaceId: SURFACE_ID, path: statePath('layout_1'), value: {foo: 'bar'}},
      containerRegistry,
      contracts
    );

    expect(decision).toEqual({kind: 'drop', reason: 'invalid-value'});
  });
});

describe('session state integration', () => {
  const activity = (event: Record<string, unknown>): NormalizedStreamEvent =>
    event as NormalizedStreamEvent;

  const snapshot = (messages: unknown[], messageId = 'snap'): NormalizedStreamEvent =>
    activity({
      type: 'ACTIVITY_SNAPSHOT',
      messageId,
      activityType: 'a2ui-surface',
      content: {messages},
      replace: false,
    });

  const createSurfaceMessage = {
    version: '1.0',
    createSurface: {surfaceId: SURFACE_ID, rootId: 'root', components: [paginationNode]},
  };

  it('forwards a conforming whole op into response.state at the op path', () => {
    const state = foldState([
      snapshot([createSurfaceMessage]),
      snapshot([
        {
          updateDataModel: {
            surfaceId: SURFACE_ID,
            path: statePath('pagination_2'),
            value: validWholePagination,
          },
        },
      ]),
    ]);

    expect(state).toEqual({'ui-1': {state: {pagination_2: validWholePagination}}});
  });

  it('leaves response.state unchanged when an invalid op is dropped', () => {
    const state = foldState([
      snapshot([createSurfaceMessage]),
      snapshot([
        {
          updateDataModel: {
            surfaceId: SURFACE_ID,
            path: statePath('pagination_2'),
            value: {page: 0},
          },
        },
      ]),
    ]);

    expect(state).toEqual({});
  });

  it('applies a partial op to only the addressed sub-path, preserving siblings', () => {
    const state = foldState([
      snapshot([createSurfaceMessage]),
      snapshot([
        {
          updateDataModel: {
            surfaceId: SURFACE_ID,
            path: statePath('pagination_2'),
            value: validWholePagination,
          },
        },
      ]),
      snapshot([
        {
          updateDataModel: {
            surfaceId: SURFACE_ID,
            path: statePath('pagination_2') + '/page',
            value: 2,
          },
        },
      ]),
    ]);

    expect(state).toEqual({
      'ui-1': {state: {pagination_2: {...validWholePagination, page: 2}}},
    });
  });

  it('drops a non-conforming partial op, keeping the prior sub-path value', () => {
    const state = foldState([
      snapshot([createSurfaceMessage]),
      snapshot([
        {
          updateDataModel: {
            surfaceId: SURFACE_ID,
            path: statePath('pagination_2'),
            value: validWholePagination,
          },
        },
      ]),
      snapshot([
        {
          updateDataModel: {
            surfaceId: SURFACE_ID,
            path: statePath('pagination_2') + '/page',
            value: 'bad',
          },
        },
      ]),
    ]);

    expect(state).toEqual({'ui-1': {state: {pagination_2: validWholePagination}}});
  });

  it('keeps two surfaces that share a node id from colliding in response.state', () => {
    // Both surfaces carry a node with the SAME id (`pagination_2`). Under a flat
    // projection they would overwrite each other at `/state/pagination_2`; the
    // per-surface data model keeps them under distinct `state[surfaceId]` keys.
    const otherSurfaceMessage = {
      version: '1.0',
      createSurface: {
        surfaceId: 'ui-2',
        rootId: 'root',
        components: [paginationNode],
      },
    };
    const firstValue = validWholePagination;
    const secondValue = {page: 3, pageSize: 24, totalEntries: 99, totalPages: 5};

    const state = foldState([
      snapshot([createSurfaceMessage, otherSurfaceMessage], 'surfaces'),
      snapshot(
        [
          {
            updateDataModel: {
              surfaceId: SURFACE_ID,
              path: statePath('pagination_2'),
              value: firstValue,
            },
          },
        ],
        'op-1'
      ),
      snapshot(
        [
          {
            updateDataModel: {
              surfaceId: 'ui-2',
              path: statePath('pagination_2'),
              value: secondValue,
            },
          },
        ],
        'op-2'
      ),
    ]);

    expect(state).toEqual({
      'ui-1': {state: {pagination_2: firstValue}},
      'ui-2': {state: {pagination_2: secondValue}},
    });
  });
});
