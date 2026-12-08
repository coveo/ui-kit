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
import {DELETED_VALUE} from './in-transit-validation.js';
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
