import {describe, expect, it} from 'vitest';
import {z} from 'zod/v4';
import type {ContractsSchema} from './contracts.js';
import {
  EMPTY_UNRECORDED_STATE,
  acceptUnrecordedWrites,
  applyInboundOps,
  applyUnrecordedWrites,
  overlayUnrecordedState,
  releaseUnrecordedState,
  type UnrecordedState,
} from './session-state.js';
import {
  DELETED_VALUE,
  deriveNodeIdentityRegistry,
  validateInboundOp,
} from './in-transit-validation.js';
import type {Activity} from './types.js';

const contracts = z.discriminatedUnion('component', [
  z.strictObject({
    component: z.literal('InstantProducts'),
    state: z.strictObject({query: z.string(), products: z.array(z.string())}).optional(),
  }),
  z.strictObject({component: z.literal('CommerceSearch'), state: z.strictObject({}).optional()}),
]) as unknown as ContractsSchema;

const activities: Activity[] = [
  {
    id: 'shell-activity',
    kind: 'a2ui-surface',
    replace: true,
    payload: {
      messages: [
        {
          version: '1.0',
          createSurface: {
            surfaceId: 'shell',
            catalogId: 'commerce',
            components: [
              {id: 'root', component: 'CommerceSearch'},
              {id: 'products', component: 'InstantProducts'},
            ],
          },
        },
      ],
    },
  },
];

const boots = {query: 'boots', products: ['boots 1']};

function update(path: string, value: unknown, surfaceId = 'shell') {
  return {version: '1.0', updateDataModel: {surfaceId, path, value}};
}

function layer(entries: Record<string, Record<string, unknown>>): UnrecordedState {
  return new Map(
    Object.entries(entries).map(([surfaceId, writes]) => [
      surfaceId,
      new Map(Object.entries(writes)),
    ])
  );
}

describe('applyInboundOps', () => {
  const state = {shell: {state: {products: boots}}};

  it('reads an empty JSON Pointer token as the key "", not as the value above it', () => {
    for (const path of ['/state/products/query/', '/state/products/']) {
      expect(applyInboundOps(state, activities, {messages: [update(path, null)]}, contracts)).toBe(
        state
      );
    }
  });

  function rootUpdate(value: unknown, path?: string) {
    return {version: '1.0', updateDataModel: {surfaceId: 'shell', path, value}};
  }

  it('replaces the whole data model of an op without a path or at "/"', () => {
    const model = {state: {root: {}}};
    for (const path of [undefined, '/']) {
      expect(
        applyInboundOps(state, activities, {messages: [rootUpdate(model, path)]}, contracts)
      ).toEqual({shell: model});
    }
  });

  it('empties the data model when the whole of it is deleted', () => {
    for (const path of [undefined, '/']) {
      expect(
        applyInboundOps(state, activities, {messages: [rootUpdate(null, path)]}, contracts)
      ).toEqual({shell: {}});
    }
  });

  it('writes under a deleted data model, as the renderer creates the missing parents', () => {
    expect(
      applyInboundOps(
        state,
        activities,
        {messages: [rootUpdate(null), update('/state/products/query', 'poles')]},
        contracts
      )
    ).toEqual({shell: {state: {products: {query: 'poles'}}}});
  });

  it('drops the whole of a replacement after a valid one when any part of it is invalid', () => {
    const valid = {state: {root: {}}};
    for (const model of [
      {state: {products: boots, root: 'not root'}},
      {state: {products: boots, ghost: {}}},
      {state: [boots]},
    ]) {
      expect(
        applyInboundOps(
          state,
          activities,
          {messages: [rootUpdate(valid), rootUpdate(model)]},
          contracts
        )
      ).toEqual({shell: valid});
    }
  });
});

describe('deleting what is not there', () => {
  const state = {shell: {state: {products: boots}}};

  it('keeps the state when an inbound deletion names no own key', () => {
    for (const path of ['/state/products/constructor', '/state/products/missing']) {
      expect(applyInboundOps(state, activities, {messages: [update(path, null)]}, contracts)).toBe(
        state
      );
    }
  });

  it('keeps the state when an unrecorded deletion names nothing, on any surface', () => {
    const deletions = layer({
      shell: {'/state/products/missing': DELETED_VALUE},
      other: {'/state/products': DELETED_VALUE},
    });

    expect(overlayUnrecordedState(state, deletions)).toBe(state);
  });
});

describe('applyInboundOps on a createSurface with an inline data model', () => {
  function createShell(dataModel: unknown) {
    return {
      version: '1.0',
      createSurface: {
        surfaceId: 'shell',
        catalogId: 'commerce',
        components: [
          {id: 'root', component: 'CommerceSearch'},
          {id: 'products', component: 'InstantProducts'},
        ],
        dataModel,
      },
    };
  }

  it('starts the state from the node states its contracts accept', () => {
    expect(
      applyInboundOps(
        {},
        activities,
        {messages: [createShell({state: {root: {}, products: boots}})]},
        contracts
      )
    ).toEqual({shell: {state: {root: {}, products: boots}}});
  });

  it('leaves out a node state that fails, an unknown node and anything beside state', () => {
    expect(
      applyInboundOps(
        {},
        activities,
        {
          messages: [
            createShell({state: {root: {}, products: 'not products', ghost: {}}, extra: 1}),
          ],
        },
        contracts
      )
    ).toEqual({shell: {state: {root: {}}}});
  });

  it('starts a re-created surface afresh from its new data model', () => {
    const state = {shell: {state: {root: {}, products: boots}}};

    expect(
      applyInboundOps(
        state,
        activities,
        {messages: [createShell({state: {products: {query: 'poles', products: []}}})]},
        contracts
      )
    ).toEqual({shell: {state: {products: {query: 'poles', products: []}}}});
  });

  it('keeps no inline node state for a surface re-created without components', () => {
    const recreated = {
      version: '1.0',
      createSurface: {surfaceId: 'shell', dataModel: {state: {products: boots}}},
    };

    expect(applyInboundOps({}, [...activities], {messages: [recreated]}, contracts)).toEqual({
      shell: {state: {}},
    });
  });

  it('applies later writes on top of the inline data model', () => {
    expect(
      applyInboundOps(
        {},
        activities,
        {
          messages: [
            createShell({state: {root: {}, products: boots}}),
            update('/state/products/query', 'poles'),
          ],
        },
        contracts
      )
    ).toEqual({shell: {state: {root: {}, products: {...boots, query: 'poles'}}}});
  });
});

describe('applyInboundOps on writes and a later updateComponents of one snapshot', () => {
  const create = {
    version: '1.0',
    createSurface: {
      surfaceId: 'shell',
      components: [{id: 'products', component: 'InstantProducts'}],
      dataModel: {state: {products: boots}},
    },
  };
  // Makes `products` a CommerceSearch, whose contract rejects the inline InstantProducts state.
  const retype = {
    version: '1.0',
    updateComponents: {
      surfaceId: 'shell',
      components: [{id: 'products', component: 'CommerceSearch'}],
    },
  };
  const surfaceActivity = (messages: unknown[]): Activity[] => [
    {id: 'shell-activity', kind: 'a2ui-surface', replace: true, payload: {messages}},
  ];

  it('validates each write against the components before it, batched or split', () => {
    const bare = {
      version: '1.0',
      createSurface: {
        surfaceId: 'shell',
        components: [{id: 'products', component: 'InstantProducts'}],
      },
    };
    const replace = {
      version: '1.0',
      updateDataModel: {surfaceId: 'shell', value: {state: {products: boots}}},
    };
    const node = update('/state/products', boots);
    for (const write of [replace, node]) {
      const batched = applyInboundOps({}, [], {messages: [bare, write, retype]}, contracts);
      let split = applyInboundOps({}, [], {messages: [bare]}, contracts);
      split = applyInboundOps(split, surfaceActivity([bare]), {messages: [write]}, contracts);
      split = applyInboundOps(
        split,
        surfaceActivity([bare, write]),
        {messages: [retype]},
        contracts
      );

      expect(batched).toEqual({shell: {state: {products: boots}}});
      expect(batched).toEqual(split);
    }
  });

  it('validates the inline data model against its own createSurface, batched or split', () => {
    const batched = applyInboundOps({}, [], {messages: [create, retype]}, contracts);
    const first = applyInboundOps({}, [], {messages: [create]}, contracts);
    const split = applyInboundOps(
      first,
      surfaceActivity([create, retype]),
      {messages: [retype]},
      contracts
    );

    expect(batched).toEqual({shell: {state: {products: boots}}});
    expect(batched).toEqual(split);
  });
});

describe('acceptUnrecordedWrites', () => {
  it('keeps the data model updates of known nodes that their contract accepts', () => {
    const accepted = update('/state/products', boots);

    expect(acceptUnrecordedWrites([accepted], activities, contracts)).toEqual({
      messages: [accepted],
      writes: [{surfaceId: 'shell', path: '/state/products', value: boots}],
    });
  });

  it('leaves out any other message', () => {
    const messages = [
      {version: '1.0', createSurface: {surfaceId: 'other', components: []}},
      {
        version: '1.0',
        updateComponents: {surfaceId: 'shell', components: [{id: 'ghost', component: 'Text'}]},
      },
      update('/state/ghost', {}),
      update('/state/products', 'not products'),
    ];

    expect(acceptUnrecordedWrites(messages, activities, contracts)).toEqual({
      messages: [],
      writes: [],
    });
  });
});

describe('applyUnrecordedWrites', () => {
  it('adds the writes, each replacing the values at and under its path', () => {
    const before = layer({shell: {'/state/products/query': 'old', '/state/root': {}}});

    const after = applyUnrecordedWrites(before, [
      {surfaceId: 'shell', path: '/state/products', value: boots},
    ]);

    // `/state` is kept as the object the write needs, without replacing what is there.
    expect([...(after.get('shell')?.keys() ?? [])]).toEqual([
      '/state/root',
      '/state',
      '/state/products',
    ]);
    expect(after.get('shell')?.get('/state/products')).toBe(boots);
    expect(before).toEqual(layer({shell: {'/state/products/query': 'old', '/state/root': {}}}));
  });

  it('replaces the whole layer of a surface with a write of its whole data model', () => {
    const before = layer({shell: {'/state/products': boots, '/state/root': {}}});
    const model = {state: {root: {}}};
    const writes = [{surfaceId: 'shell', path: '', value: model}];

    expect(applyUnrecordedWrites(before, writes)).toEqual(layer({shell: {'': model}}));
  });

  it('deletes the whole data model, and re-creates it under a later write', () => {
    const recorded = {shell: {state: {root: {}, products: boots}}};
    const deleted = applyUnrecordedWrites(EMPTY_UNRECORDED_STATE, [
      {surfaceId: 'shell', path: '', value: DELETED_VALUE},
    ]);
    const written = applyUnrecordedWrites(deleted, [
      {surfaceId: 'shell', path: '/state/products/query', value: 'poles'},
    ]);

    expect(overlayUnrecordedState(recorded, deleted)).toEqual({shell: {}});
    expect(overlayUnrecordedState(recorded, written)).toEqual({
      shell: {state: {products: {query: 'poles'}}},
    });
  });

  it('returns the same layer when there is nothing to write', () => {
    const before = layer({shell: {'/state/products': boots}});

    expect(applyUnrecordedWrites(before, [])).toBe(before);
  });
});

describe('releaseUnrecordedState', () => {
  const before = layer({shell: {'/state/products': boots, '/state/root': {}}});

  function release(messages: unknown[]) {
    return releaseUnrecordedState(before, activities, {messages}, contracts);
  }

  it('drops the values at or under a path a recorded write sets', () => {
    expect(release([update('/state/products', boots)])).toEqual(
      layer({shell: {'/state/root': {}}})
    );
    expect(
      releaseUnrecordedState(
        layer({shell: {'/state/products/query': 'boots'}}),
        activities,
        {messages: [update('/state/products', boots)]},
        contracts
      )
    ).toEqual(new Map());
  });

  it('writes a recorded write under a value into that value, keeping its other fields', () => {
    expect(release([update('/state/products/query', 'jackets')])).toEqual(
      layer({shell: {'/state/products': {...boots, query: 'jackets'}, '/state/root': {}}})
    );
  });

  it('shows the state the renderer reaches by applying the writes in order', () => {
    const recorded = {shell: {state: {root: {}, products: {query: 'jackets', products: []}}}};

    const released = release([update('/state/products/query', 'jackets')]);

    expect(overlayUnrecordedState(recorded, released)).toEqual({
      shell: {state: {root: {}, products: {query: 'jackets', products: ['boots 1']}}},
    });
  });

  it('keeps an unrecorded deletion when a recorded write deletes under it', () => {
    const deleted = releaseUnrecordedState(
      applyUnrecordedWrites(EMPTY_UNRECORDED_STATE, [
        {surfaceId: 'shell', path: '/state/products', value: DELETED_VALUE},
      ]),
      activities,
      {messages: [update('/state/products/query', null)]},
      contracts
    );

    expect(overlayUnrecordedState({shell: {state: {root: {}, products: boots}}}, deleted)).toEqual({
      shell: {state: {root: {}}},
    });
  });

  it('keeps a value a concurrent write re-created under a deletion', () => {
    const recreated = applyUnrecordedWrites(EMPTY_UNRECORDED_STATE, [
      {surfaceId: 'shell', path: '/state/products', value: DELETED_VALUE},
      {surfaceId: 'shell', path: '/state/products/query', value: 'poles'},
    ]);

    const released = releaseUnrecordedState(
      recreated,
      activities,
      {messages: [update('/state/products/query', null)]},
      contracts
    );

    expect(overlayUnrecordedState({shell: {state: {root: {}, products: boots}}}, released)).toEqual(
      {shell: {state: {root: {}, products: {}}}}
    );
  });

  it('drops the whole layer of a surface when a recorded write replaces its data model', () => {
    expect(release([{version: '1.0', updateDataModel: {surfaceId: 'shell', value: null}}])).toEqual(
      new Map()
    );
  });

  it('writes a recorded write into an unrecorded data model, keeping its other nodes', () => {
    const model = {state: {root: {}, products: boots}};
    const released = releaseUnrecordedState(
      layer({shell: {'': model}}),
      activities,
      {messages: [update('/state/products/query', 'jackets')]},
      contracts
    );

    expect(released).toEqual(
      layer({shell: {'': {state: {root: {}, products: {...boots, query: 'jackets'}}}}})
    );
    expect(overlayUnrecordedState({shell: {state: {products: boots}}}, released)).toEqual({
      shell: {state: {root: {}, products: {...boots, query: 'jackets'}}},
    });
  });

  it('keeps an unrecorded deletion of the data model when a recorded write deletes under it', () => {
    const released = releaseUnrecordedState(
      layer({shell: {'': DELETED_VALUE}}),
      activities,
      {messages: [update('/state/products', null)]},
      contracts
    );

    expect(overlayUnrecordedState({shell: {state: {root: {}, products: boots}}}, released)).toEqual(
      {shell: {}}
    );
  });

  it('drops the surfaces a recorded activity creates or deletes', () => {
    expect(release([{version: '1.0', deleteSurface: {surfaceId: 'shell'}}])).toEqual(new Map());
  });

  it('returns the same layer when a recorded write leaves it be', () => {
    expect(release([update('/state/products', boots, 'other')])).toBe(before);
    expect(
      releaseUnrecordedState(EMPTY_UNRECORDED_STATE, activities, {messages: []}, contracts)
    ).toBe(EMPTY_UNRECORDED_STATE);
  });
});

describe('the parents a concurrent write creates', () => {
  const write = (path: string, value: unknown) => ({surfaceId: 'shell', path, value});

  function recordedDeletion(unrecorded: UnrecordedState, path: string) {
    return releaseUnrecordedState(
      unrecorded,
      activities,
      {messages: [update(path, null)]},
      contracts
    );
  }

  it('keeps a parent the recorded state lacks when a recorded deletion removes the write', () => {
    const recorded = {shell: {state: {root: {}}}};
    const written = applyUnrecordedWrites(EMPTY_UNRECORDED_STATE, [
      write('/state/products/query', 'poles'),
    ]);

    const released = recordedDeletion(written, '/state/products/query');

    expect(overlayUnrecordedState(recorded, released)).toEqual({
      shell: {state: {root: {}, products: {}}},
    });
  });

  it('keeps the parents of a write that a later deletion removes', () => {
    const recorded = {shell: {state: {root: {}}}};
    const written = applyUnrecordedWrites(EMPTY_UNRECORDED_STATE, [
      write('/state/products/nested/field', 'poles'),
      write('/state/products/nested/field', DELETED_VALUE),
    ]);

    expect(overlayUnrecordedState(recorded, written)).toEqual({
      shell: {state: {root: {}, products: {nested: {}}}},
    });
  });

  it('replaces a value that is no object with the parent a write needs', () => {
    const recorded = {shell: {state: {root: {}}}};
    const written = applyUnrecordedWrites(EMPTY_UNRECORDED_STATE, [
      write('/state/products', 'poles'),
      write('/state/products/query', 'poles'),
      write('/state/products/query', DELETED_VALUE),
    ]);

    expect(overlayUnrecordedState(recorded, written)).toEqual({
      shell: {state: {root: {}, products: {}}},
    });
  });

  it('leaves the recorded parents as they are', () => {
    const recorded = {shell: {state: {root: {}, products: boots}}};
    const written = applyUnrecordedWrites(EMPTY_UNRECORDED_STATE, [
      write('/state/products/query', 'poles'),
    ]);

    expect(overlayUnrecordedState(recorded, written)).toEqual({
      shell: {state: {root: {}, products: {...boots, query: 'poles'}}},
    });
  });
});

describe('acceptUnrecordedWrites on the whole data model', () => {
  // ADR-020: an unrecorded answer only updates the data model of known nodes. A whole-model write
  // would also replace surface-level keys, such as the loading flag, that the layer does not hold.
  it('leaves out every write of the whole data model, valid or not, and keeps the node writes', () => {
    const nodeWrite = update('/state/products/query', 'poles');
    const wholeModel = [
      {state: {root: {}, products: boots}},
      {isLoading: false, state: {root: {}}},
      {state: {root: {}, ghost: {}}},
      null,
    ].flatMap((value) => [
      {version: '1.0', updateDataModel: {surfaceId: 'shell', value}},
      {version: '1.0', updateDataModel: {surfaceId: 'shell', path: '/', value}},
    ]);

    expect(acceptUnrecordedWrites([...wholeModel, nodeWrite], activities, contracts)).toEqual({
      messages: [nodeWrite],
      writes: [{surfaceId: 'shell', path: '/state/products/query', value: 'poles'}],
    });
  });
});

describe('overlayUnrecordedState', () => {
  it('writes the layer on top of the recorded state', () => {
    const state = {shell: {state: {root: {}, products: {query: '', products: []}}}};

    expect(overlayUnrecordedState(state, layer({shell: {'/state/products': boots}}))).toEqual({
      shell: {state: {root: {}, products: boots}},
    });
    expect(state.shell.state.products).toEqual({query: '', products: []});
  });

  it('returns the recorded state when the layer is empty', () => {
    const state = {shell: {state: {}}};

    expect(overlayUnrecordedState(state, EMPTY_UNRECORDED_STATE)).toBe(state);
  });
});

/** Cases the laws in `session-state.laws.property.test.ts` rarely build. */
describe('edge cases of the state rules', () => {
  it('keeps the state when a forwarded deletion names a key the node state lacks', () => {
    const state = {shell: {state: {products: {products: []}}}};

    expect(
      applyInboundOps(
        state,
        activities,
        {messages: [update('/state/products/query', null)]},
        contracts
      )
    ).toBe(state);
  });

  it('keeps the state when the whole data model of a surface without state is deleted', () => {
    const state = {other: {state: {}}};

    expect(applyInboundOps(state, activities, {messages: [update('/', null)]}, contracts)).toBe(
      state
    );
  });

  it('reads the data model update of a message whose createSurface names no surface', () => {
    const message = {
      createSurface: {surfaceId: 7, components: []},
      updateDataModel: {surfaceId: 'shell', path: '/state/products', value: boots},
    };

    expect(applyInboundOps({}, activities, {messages: [message]}, contracts)).toEqual({
      shell: {state: {products: boots}},
    });
  });

  it('leaves out of an unrecorded answer what is no object and a write beside another operation', () => {
    const write = update('/state/products', boots);
    const besideCreate = {...write, createSurface: {surfaceId: 'shell'}};
    const besideDelete = {...write, deleteSurface: {surfaceId: 'shell'}};

    expect(
      acceptUnrecordedWrites([null, 'x', besideCreate, besideDelete, write], activities, contracts)
        .messages
    ).toEqual([write]);
  });

  it('keeps the layer as it is when a recorded write of its surface lands beside its writes', () => {
    const before = layer({shell: {'/state/products': boots}});

    expect(
      releaseUnrecordedState(before, activities, {messages: [update('/state/root', {})]}, contracts)
    ).toBe(before);
  });

  it('drops a partial op without a value, even at an optional field', () => {
    const optional = z.discriminatedUnion('component', [
      z.strictObject({
        component: z.literal('InstantProducts'),
        state: z.strictObject({query: z.string().optional()}),
      }),
    ]) as unknown as ContractsSchema;

    expect(
      validateInboundOp(
        {surfaceId: 'shell', path: '/state/products/query', value: undefined},
        deriveNodeIdentityRegistry(activities),
        optional
      )
    ).toEqual({kind: 'drop', reason: 'invalid-value'});
  });
});
