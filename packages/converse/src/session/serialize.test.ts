import fc from 'fast-check';
import {describe, expect, it} from 'vitest';
import {
  restoreSession,
  serializeSession,
  SERIALIZED_SESSION_VERSION,
  STREAM_INTERRUPTED_ERROR,
  SerializedSessionCatalogIdMismatchError,
  UnsupportedSerializedSessionVersionError,
  type SerializedSession,
} from './serialize.js';
import type {SessionStoreState} from './store.js';
import type {StoredTurn, Turn, TurnResponse} from './types.js';

const CATALOG_ID = 'catalog-1';

function turn(
  overrides: Omit<Partial<Turn>, 'response'> & Pick<Turn, 'id'> & {response?: Partial<TurnResponse>}
): Turn {
  return {
    id: overrides.id,
    input: overrides.input ?? {},
    status: overrides.status ?? 'complete',
    response: {
      activities: [],
      surfaces: [],
      ...overrides.response,
    },
    ...(overrides.error !== undefined ? {error: overrides.error} : {}),
    ...(overrides.reason !== undefined ? {reason: overrides.reason} : {}),
    ...(overrides.errorCode !== undefined ? {errorCode: overrides.errorCode} : {}),
  };
}

function state(overrides: Partial<SessionStoreState<Turn>> = {}): SessionStoreState<Turn> {
  return {turns: [], ...overrides};
}

describe('serializeSession', () => {
  it('stamps the current integer version >= 1', () => {
    const result = serializeSession(state(), CATALOG_ID);
    expect(result.version).toBe(SERIALIZED_SESSION_VERSION);
    expect(Number.isInteger(result.version)).toBe(true);
    expect(result.version).toBeGreaterThanOrEqual(1);
  });

  it('records the catalog ID the session declares', () => {
    expect(serializeSession(state(), CATALOG_ID).catalogId).toBe(CATALOG_ID);
  });

  it('persists id/input/status/error and activities for every turn', () => {
    const t1 = turn({
      id: 't1',
      input: {prompt: 'hello'},
      status: 'error',
      error: 'boom',
      response: {
        activities: [{id: 'a1', kind: 'k', replace: false, payload: {}}],
        surfaces: [],
      },
    });
    const t2 = turn({id: 't2', input: {}, status: 'complete'});

    const result = serializeSession(state({turns: [t1, t2], activeTurnId: 't2'}), CATALOG_ID);

    expect(result.turns[0]).toMatchObject({
      id: 't1',
      input: {prompt: 'hello'},
      status: 'error',
      error: 'boom',
    });
    expect(result.turns[0].response.activities).toEqual([
      {id: 'a1', kind: 'k', replace: false, payload: {}},
    ]);
    expect(result.turns[1].error).toBeUndefined();
  });

  it('persists agent facet only for turns that have an agent', () => {
    const withAgent = turn({
      id: 't1',
      response: {
        activities: [],
        surfaces: [],
        agent: {messages: [{content: 'hi', role: 'assistant'}], toolCalls: []},
      },
    });
    const withoutAgent = turn({id: 't2'});

    const result = serializeSession(
      state({turns: [withAgent, withoutAgent], activeTurnId: 't2'}),
      CATALOG_ID
    );

    expect(result.turns[0].response.agent).toEqual({
      messages: [{content: 'hi', role: 'assistant'}],
      toolCalls: [],
    });
    expect(result.turns[1].response.agent).toBeUndefined();
  });

  it('persists the session state, keyed by surface', () => {
    const result = serializeSession(
      state({turns: [turn({id: 'old'}), turn({id: 'active'})], state: {s1: {a: 1}, s2: {b: 2}}}),
      CATALOG_ID
    );

    expect(result.state).toEqual({s1: {a: 1}, s2: {b: 2}});
    expect('state' in result.turns[0].response).toBe(false);
  });

  it('does not persist response.surfaces', () => {
    const t = turn({
      id: 't1',
      response: {
        activities: [],
        surfaces: [{surfaceId: 's', rootComponentType: 'CommerceSearch', isLoading: false}],
      },
    });

    const result = serializeSession(state({turns: [t], activeTurnId: 't1'}), CATALOG_ID);

    expect('surfaces' in result.turns[0].response).toBe(false);
  });

  it('persists session-level continuity keys', () => {
    const result = serializeSession(
      state({sessionId: 'sid', sessionToken: 'tok', activeTurnId: undefined}),
      CATALOG_ID
    );
    expect(result.sessionId).toBe('sid');
    expect(result.sessionToken).toBe('tok');
  });
});

describe('restoreSession', () => {
  it('rejects an unsupported version without partially populating a session', () => {
    const bad = {version: 999, turns: []} as unknown as SerializedSession;
    let caught: unknown;
    try {
      restoreSession(bad, {catalogId: CATALOG_ID});
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(UnsupportedSerializedSessionVersionError);
    expect(caught).toMatchObject({
      name: 'UnsupportedSerializedSessionVersionError',
      message: `Unsupported serialized-session version: 999. This client supports version ${SERIALIZED_SESSION_VERSION}.`,
    });
  });

  it.each([
    ['another catalog ID', 'catalog-2'],
    ['no catalog ID', undefined],
  ])(
    'rejects a session serialized with %s without partially populating a session',
    (_label, id) => {
      const serialized = {
        ...serializeSession(state({turns: [turn({id: 't1'})], sessionId: 'sid'}), CATALOG_ID),
        catalogId: id,
      } as unknown as SerializedSession;
      let produced: unknown;
      let caught: unknown;

      try {
        produced = restoreSession(serialized, {catalogId: CATALOG_ID});
      } catch (error) {
        caught = error;
      }

      expect(caught).toBeInstanceOf(SerializedSessionCatalogIdMismatchError);
      expect(caught).toMatchObject({
        name: 'SerializedSessionCatalogIdMismatchError',
        message: `Serialized-session catalog ID mismatch: ${String(id)}. This session declares ${CATALOG_ID}.`,
        serializedCatalogId: id,
        catalogId: CATALOG_ID,
      });
      expect(produced).toBeUndefined();
    }
  );

  it('rejects an unsupported version before it compares the catalog IDs', () => {
    const bad = {version: 7, catalogId: 'catalog-2', turns: []} as unknown as SerializedSession;

    expect(() => restoreSession(bad, {catalogId: CATALOG_ID})).toThrow(
      UnsupportedSerializedSessionVersionError
    );
  });

  it('rejects a version 6 session holding candidate v1.0 surface messages', () => {
    const v6 = {
      version: 6,
      sessionId: 'sid',
      sessionToken: 'tok',
      turns: [
        {
          id: 't1',
          input: {prompt: 'shoes'},
          status: 'complete',
          response: {
            activities: [
              {
                id: 'a1',
                kind: 'a2ui-surface',
                replace: false,
                payload: {
                  messages: [
                    {
                      version: 'v1.0',
                      createSurface: {
                        surfaceId: 'search-surface',
                        catalogId: 'c',
                        components: [
                          {id: 'search-root', component: 'Text', text: {path: '/title'}},
                        ],
                      },
                    },
                  ],
                },
              },
            ],
          },
        },
      ],
      state: {'search-surface': {title: 'Shoes'}},
    } as unknown as SerializedSession;
    let produced: unknown;
    let caught: unknown;

    try {
      produced = restoreSession(v6, {catalogId: CATALOG_ID});
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(UnsupportedSerializedSessionVersionError);
    expect((caught as UnsupportedSerializedSessionVersionError).version).toBe(6);
    expect(produced).toBeUndefined();
  });

  it('round-trips the session state and continuity keys', () => {
    const original = state({
      turns: [turn({id: 'active'})],
      activeTurnId: 'active',
      sessionId: 'sid',
      sessionToken: 'tok',
      state: {s1: {a: 1}},
    });

    const restored = restoreSession(serializeSession(original, CATALOG_ID), {
      catalogId: CATALOG_ID,
    });

    expect(restored.activeTurnId).toBe('active');
    expect(restored.sessionId).toBe('sid');
    expect(restored.sessionToken).toBe('tok');
    expect(restored.state).toEqual({s1: {a: 1}});
  });

  it('re-derives the renderer stream from every turn, in order', () => {
    const surfaceActivity = (id: string, messages: unknown[]) => ({
      id,
      kind: 'a2ui-surface',
      replace: false,
      payload: {messages},
    });
    const restored = restoreSession(
      serializeSession(
        state({
          turns: [
            turn({
              id: 't1',
              response: {
                activities: [
                  surfaceActivity('a1', [
                    {version: '1.0', createSurface: {surfaceId: 's1', catalogId: 'c'}},
                  ]),
                ],
              },
            }),
            turn({
              id: 't2',
              response: {
                activities: [
                  surfaceActivity('a2', [{version: '1.0', deleteSurface: {surfaceId: 's1'}}]),
                ],
              },
            }),
          ],
        }),
        CATALOG_ID
      ),
      {catalogId: CATALOG_ID}
    );

    expect(restored.rendererStream?.messages).toEqual([
      {version: '1.0', createSurface: {surfaceId: 's1', catalogId: 'c'}},
      {version: '1.0', deleteSurface: {surfaceId: 's1'}},
    ]);
  });

  it('round-trips the reason and errorCode of errored turns and the initialization', () => {
    const failed = turn({
      id: 't1',
      status: 'error',
      error: 'busy',
      reason: 'failed',
      errorCode: 'AGENT:UPSTREAM_TIMEOUT',
    });
    const cancelled = turn({id: 't2', status: 'error', error: 'Cancelled', reason: 'cancelled'});
    const initialization = {
      activities: [],
      status: 'error' as const,
      error: 'late',
      reason: 'failed' as const,
      errorCode: 'AGENT:UPSTREAM_TIMEOUT',
    };

    const serialized = serializeSession(
      state({turns: [failed, cancelled], initialization}),
      CATALOG_ID
    );
    const restored = restoreSession(serialized, {catalogId: CATALOG_ID});

    expect(serialized.turns[0]).toMatchObject({
      reason: 'failed',
      errorCode: 'AGENT:UPSTREAM_TIMEOUT',
    });
    expect(serialized.turns[1]).toMatchObject({reason: 'cancelled'});
    expect(serialized.turns[1]).not.toHaveProperty('errorCode');
    expect(restored.turns).toEqual([failed, cancelled]);
    expect(restored.initialization).toEqual(initialization);
  });

  it('downgrades a streaming turn to error while preserving its partial response', () => {
    const streaming = turn({
      id: 't1',
      status: 'streaming',
      response: {
        activities: [{id: 'a1', kind: 'k', replace: false, payload: {x: 1}}],
        surfaces: [],
        agent: {messages: [{content: 'partial', role: 'assistant'}], toolCalls: []},
      },
    });

    const restored = restoreSession(
      serializeSession(state({turns: [streaming], activeTurnId: 't1'}), CATALOG_ID),
      {catalogId: CATALOG_ID}
    );

    expect(restored.turns[0].status).toBe('error');
    expect(restored.turns[0].error).toBe(STREAM_INTERRUPTED_ERROR);
    expect(restored.turns[0].reason).toBe('failed');
    expect(restored.turns[0].response.activities).toEqual([
      {id: 'a1', kind: 'k', replace: false, payload: {x: 1}},
    ]);
    expect(restored.turns[0].response.agent).toEqual({
      messages: [{content: 'partial', role: 'assistant'}],
      toolCalls: [],
    });
  });

  it('re-derives surfaces from activities rather than a persisted value', () => {
    const t = turn({
      id: 't1',
      response: {
        activities: [],
        surfaces: [{surfaceId: 's', rootComponentType: 'CommerceSearch', isLoading: false}],
      },
    });

    const restored = restoreSession(
      serializeSession(state({turns: [t], activeTurnId: 't1'}), CATALOG_ID),
      {catalogId: CATALOG_ID}
    );

    // Surfaces are re-derived from `activities` via the fold's derivation, not
    // read from the (never-persisted) input value: empty activities → [].
    expect(restored.turns[0].response.surfaces).toEqual([]);
  });

  it('does not feed non-surface activity messages to the renderer on restore', () => {
    const restored = restoreSession(
      serializeSession(
        state({
          turns: [
            turn({
              id: 't1',
              response: {
                activities: [
                  {
                    id: 'other',
                    kind: 'tool',
                    replace: false,
                    payload: {
                      messages: [{version: '1.0', createSurface: {surfaceId: 'not-a-surface'}}],
                    },
                  },
                ],
              },
            }),
          ],
        }),
        CATALOG_ID
      ),
      {catalogId: CATALOG_ID}
    );

    expect(restored.rendererStream?.messages).toEqual([]);
  });

  it('restores optional session keys only when they were persisted (ADR-011)', () => {
    const optionalString = fc.oneof(fc.constant(undefined), fc.string({maxLength: 24}));
    fc.assert(
      fc.property(
        optionalString,
        optionalString,
        optionalString,
        (sessionId, sessionToken, activeTurnId) => {
          const original = state({
            turns: [],
            ...(sessionId !== undefined && {sessionId}),
            ...(sessionToken !== undefined && {sessionToken}),
            ...(activeTurnId !== undefined && {activeTurnId}),
          });
          const serialized = serializeSession(original, CATALOG_ID);
          const restored = restoreSession(serialized, {catalogId: CATALOG_ID});

          expect(Object.hasOwn(serialized, 'sessionId')).toBe(sessionId !== undefined);
          expect(Object.hasOwn(serialized, 'sessionToken')).toBe(sessionToken !== undefined);
          expect(Object.hasOwn(serialized, 'activeTurnId')).toBe(activeTurnId !== undefined);
          expect(serialized.sessionId).toBe(sessionId);
          expect(serialized.sessionToken).toBe(sessionToken);
          expect(serialized.activeTurnId).toBe(activeTurnId);
          expect(Object.hasOwn(restored, 'sessionId')).toBe(sessionId !== undefined);
          expect(Object.hasOwn(restored, 'sessionToken')).toBe(sessionToken !== undefined);
          expect(Object.hasOwn(restored, 'activeTurnId')).toBe(activeTurnId !== undefined);
          expect(restored.sessionId).toBe(sessionId);
          expect(restored.sessionToken).toBe(sessionToken);
          expect(restored.activeTurnId).toBe(activeTurnId);
          expect(Object.hasOwn(restored, 'initialization')).toBe(false);
        }
      ),
      {numRuns: 100}
    );
  });

  it('restores private server turn IDs only when explicitly requested (ADR-011)', () => {
    const serialized = serializeSession(
      state({
        turns: [
          {...turn({id: 'private'}), serverTurnId: 'server-turn-1'} as StoredTurn,
          turn({id: 'public'}),
        ],
      }),
      CATALOG_ID
    );

    const publicRestore = restoreSession(serialized, {catalogId: CATALOG_ID});
    const privateRestore = restoreSession(serialized, {
      catalogId: CATALOG_ID,
      keepServerTurnIds: true,
    });

    expect(publicRestore.turns[0]).not.toHaveProperty('serverTurnId');
    expect(privateRestore.turns[0]).toHaveProperty('serverTurnId', 'server-turn-1');
    expect(privateRestore.turns[1]).not.toHaveProperty('serverTurnId');
  });
});
