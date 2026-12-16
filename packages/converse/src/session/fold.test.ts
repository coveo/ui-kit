import {afterEach, describe, expect, it, vi} from 'vitest';
import type {NormalizedStreamEvent} from '@/src/internal/api/protocol/stream-types.js';
import {concurrentAction} from './announced-actions.js';
import {createTurn, deriveSurfaces, foldActivities, foldInitialization} from './fold.js';
import {EMPTY_RENDERER_STREAM, appendToRendererStream} from './renderer-stream.js';
import {isTurnOpeningAction} from './turn-opening.js';
import type {A2uiMessage, Activity} from './types.js';

/** The messages a renderer receives for the surface activities of a folded turn. */
function rendererMessages(activities: readonly Activity[]): readonly A2uiMessage[] {
  let stream = EMPTY_RENDERER_STREAM;
  for (const activity of activities) {
    const messages = activity.payload['messages'];
    if (activity.kind === 'a2ui-surface' && Array.isArray(messages)) {
      stream = appendToRendererStream(stream, messages);
    }
  }
  return stream.messages;
}

/**
 * Unit tests for the Turn/TurnResponse shape produced by the fold.
 *
 * Covers the honest input/response split, the presence/absence of `error`, the
 * `state` default, and the agent-facet presence rule ("present ONLY when the
 * router invoked an agent").
 */

const activity = (event: Record<string, unknown>): NormalizedStreamEvent =>
  event as NormalizedStreamEvent;

const runFinished = activity({type: 'RUN_FINISHED'});
const runError = activity({type: 'RUN_ERROR', message: 'boom'});
const textMessageStart = activity({type: 'TEXT_MESSAGE_START', role: 'assistant'});
const activitySnapshot = activity({
  type: 'ACTIVITY_SNAPSHOT',
  messageId: 'm1',
  activityType: 'commerce-search',
  content: {foo: 'bar'},
});

describe('fold Turn/TurnResponse shape', () => {
  describe('serverTurnId', () => {
    const runStarted = activity({
      type: 'RUN_STARTED',
      threadId: 's',
      runId: 'r',
      turnId: 'server-turn-1',
    });

    it('takes the turnId of RUN_STARTED and keeps it through the rest of the run', () => {
      const turn = foldActivities(
        createTurn('t1', {prompt: 'hi'}),
        [runStarted, activitySnapshot, runFinished],
        {keepServerTurnId: true}
      );

      expect(turn).toMatchObject({id: 't1', serverTurnId: 'server-turn-1', status: 'complete'});
    });

    it.each([
      ['no turnId', {}],
      ['a turnId that is not a string', {turnId: 42}],
      ['a blank turnId', {turnId: ''}],
    ])('stays absent when RUN_STARTED has %s', (_label, fields) => {
      const turn = foldActivities(
        createTurn('t1', {prompt: 'hi'}),
        [activity({type: 'RUN_STARTED', threadId: 's', runId: 'r', ...fields}), runFinished],
        {keepServerTurnId: true}
      );

      expect(turn).not.toHaveProperty('serverTurnId');
    });

    it('is never set without keepServerTurnId', () => {
      const turn = foldActivities(createTurn('t1', {prompt: 'hi'}), [runStarted, runFinished]);

      expect(turn).not.toHaveProperty('serverTurnId');
    });
  });

  describe('error is present iff status === "error"', () => {
    it('sets status "error" and an error message on a RUN_ERROR sequence', () => {
      const turn = foldActivities(createTurn('t1', {prompt: 'hi'}), [runError]);

      expect(turn).toMatchObject({status: 'error', error: 'boom', reason: 'failed'});
      expect(turn).not.toHaveProperty('errorCode');
    });

    it('marks a RUN_ERROR failed and keeps its code', () => {
      const turn = foldActivities(createTurn('t1', {prompt: 'hi'}), [
        activity({type: 'RUN_ERROR', message: 'busy', code: 'AGENT:UPSTREAM_TIMEOUT'}),
      ]);

      expect(turn).toMatchObject({
        status: 'error',
        error: 'busy',
        reason: 'failed',
        errorCode: 'AGENT:UPSTREAM_TIMEOUT',
      });
    });

    it('carries reason and errorCode into the initialization', () => {
      const initialization = foldInitialization(
        {activities: [], status: 'streaming'},
        activity({type: 'RUN_ERROR', message: 'late', code: 'AGENT:UPSTREAM_TIMEOUT'})
      );

      expect(initialization).toEqual({
        activities: [],
        status: 'error',
        error: 'late',
        reason: 'failed',
        errorCode: 'AGENT:UPSTREAM_TIMEOUT',
      });
    });

    it('omits error on a completed (RUN_FINISHED) sequence', () => {
      const turn = foldActivities(createTurn('t1', {prompt: 'hi'}), [
        textMessageStart,
        runFinished,
      ]);

      expect(turn.status).toBe('complete');
      expect(turn.error).toBeUndefined();
      expect('error' in turn).toBe(false);
    });

    it('omits error while a turn is still streaming', () => {
      const turn = foldActivities(createTurn('t1', {prompt: 'hi'}), [textMessageStart]);

      expect(turn.status).toBe('streaming');
      expect('error' in turn).toBe(false);
    });
  });

  describe('input.prompt', () => {
    it('exposes the submitted prompt at input.prompt', () => {
      const turn = createTurn('t1', {prompt: 'find shoes'});

      expect(turn.input.prompt).toBe('find shoes');
    });

    it('omits input.prompt for a prompt-less (dispatched-action) turn', () => {
      const turn = foldActivities(createTurn('t1', {}), [activitySnapshot]);

      expect(turn.input.prompt).toBeUndefined();
      expect('prompt' in turn.input).toBe(false);
    });
  });

  describe('agent facet presence', () => {
    it('populates response.agent with messages and toolCalls when the router invoked an agent', () => {
      const turn = foldActivities(createTurn('t1', {prompt: 'hi'}), [
        textMessageStart,
        activity({type: 'TEXT_MESSAGE_CONTENT', delta: 'hello'}),
        runFinished,
      ]);

      expect(turn.response.agent).toBeDefined();
      expect(turn.response.agent?.messages).toEqual([{content: 'hello', role: 'assistant'}]);
      expect(turn.response.agent?.toolCalls).toEqual([]);
    });

    // The fold's ACTIVITY_SNAPSHOT case must not materialize an empty
    // `response.agent` facet. `response.agent` is created only by genuinely
    // agent-invoking events (TEXT_MESSAGE_*, TOOL_CALL_*),
    // so a turn the router never routed to an agent has `response.agent`
    // omitted entirely.
    it('omits response.agent for a turn the router did not route to an agent', () => {
      const turn = foldActivities(createTurn('t1', {}), [activitySnapshot, runFinished]);

      expect(turn.response.agent).toBeUndefined();
      expect('agent' in turn.response).toBe(false);
    });

    it('ignores reasoning events', () => {
      const turn = foldActivities(createTurn('t1', {prompt: 'hi'}), [
        activity({type: 'REASONING_MESSAGE_START', messageId: 'r1', role: 'reasoning'}),
        activity({type: 'REASONING_MESSAGE_CONTENT', messageId: 'r1', delta: 'thinking'}),
        activity({type: 'REASONING_MESSAGE_END', messageId: 'r1'}),
      ]);

      expect(turn.response.agent).toBeUndefined();
    });
  });
});

/**
 * Surface derivation folded into the fold.
 *
 * The fold computes `response.surfaces` once from the surface-bearing
 * (`a2ui-surface`) activities, and target resolution reads that projection.
 */
const surfaceMessage = (surfaceId: string, rootComponentType: string) => {
  // A2-UI v1.0: the surface root is the canonical node with `id: "root"`; the envelope carries
  // no `rootId`.
  return {
    version: '1.0',
    createSurface: {
      catalogId: 'commerce',
      surfaceId,
      components: [{id: 'root', component: rootComponentType}],
    },
  };
};

const surfaceSnapshot = (messages: unknown[]): NormalizedStreamEvent =>
  activity({
    type: 'ACTIVITY_SNAPSHOT',
    messageId: 'surface-activity',
    activityType: 'a2ui-surface',
    content: {messages},
    replace: false,
  });

describe('fold event metadata', () => {
  it('keeps the AG-UI metadata of a snapshot on its activity', () => {
    const metadata = {turnOpeningActions: {bar: ['selectAction']}};
    const turn = foldActivities(createTurn('t1', {}), [
      activity({
        type: 'ACTIVITY_SNAPSHOT',
        messageId: 'bar-activity',
        activityType: 'a2ui-surface',
        content: {messages: []},
        metadata,
      }),
    ]);

    expect(turn.response.activities[0].metadata).toEqual(metadata);
  });

  it('adds no metadata to an activity whose event has none', () => {
    const turn = foldActivities(createTurn('t1', {}), [surfaceSnapshot([])]);

    expect(turn.response.activities[0]).not.toHaveProperty('metadata');
  });

  const barSnapshot = (metadata?: Record<string, unknown>): NormalizedStreamEvent =>
    activity({
      type: 'ACTIVITY_SNAPSHOT',
      messageId: 'bar-activity',
      activityType: 'a2ui-surface',
      content: {messages: []},
      replace: true,
      ...(metadata && {metadata}),
    });

  it('keeps the metadata of a replaced snapshot when the replacing one has none', () => {
    const metadata = {turnOpeningActions: {bar: ['selectAction']}};
    const turn = foldActivities(createTurn('t1', {}), [barSnapshot(metadata), barSnapshot()]);

    expect(turn.response.activities).toHaveLength(1);
    expect(turn.response.activities[0].metadata).toEqual(metadata);
  });

  it('merges the metadata of a replacing snapshot onto the replaced one, by entry', () => {
    const turn = foldActivities(createTurn('t1', {}), [
      barSnapshot({turnOpeningActions: {bar: ['selectAction'], other: ['selectAction']}}),
      barSnapshot({turnOpeningActions: {bar: []}}),
    ]);

    expect(turn.response.activities[0].metadata).toEqual({
      turnOpeningActions: {bar: [], other: ['selectAction']},
    });
  });

  it('keeps an earlier turn-opening announcement that a replacing snapshot sends malformed (ADR-019)', () => {
    const turn = foldActivities(createTurn('t1', {}), [
      barSnapshot({turnOpeningActions: {bar: ['selectAction'], other: ['selectAction']}}),
      barSnapshot({turnOpeningActions: {bar: 'selectAction', other: []}}),
    ]);

    expect(turn.response.activities[0].metadata).toEqual({
      turnOpeningActions: {bar: ['selectAction'], other: []},
    });
    expect(isTurnOpeningAction(turn.response.activities, 'bar', 'selectAction')).toBe(true);
  });

  it('keeps an earlier concurrent-action announcement that a replacing snapshot sends malformed', () => {
    const cached = {fetchInstantProducts: {cache: {ttlMs: 60000}}};
    const turn = foldActivities(createTurn('t1', {}), [
      barSnapshot({concurrentActions: {bar: cached}}),
      barSnapshot({concurrentActions: {bar: {fetchInstantProducts: {cache: {ttlMs: -1}}}}}),
    ]);

    expect(turn.response.activities[0].metadata).toEqual({concurrentActions: {bar: cached}});
    expect(concurrentAction(turn.response.activities, 'bar', 'fetchInstantProducts')).toEqual({
      cache: {ttlMs: 60000},
    });
  });

  it.each([[['selectAction']], [null], ['bar']])(
    'keeps the earlier announcements when a replacing snapshot sends %j in place of them',
    (malformed) => {
      const metadata = {turnOpeningActions: {bar: ['selectAction']}};
      const turn = foldActivities(createTurn('t1', {}), [
        barSnapshot(metadata),
        barSnapshot({turnOpeningActions: malformed}),
      ]);

      expect(turn.response.activities[0].metadata).toEqual(metadata);
    }
  );

  it('merges an entry that is no announcement by key, as the payload is', () => {
    const turn = foldActivities(createTurn('t1', {}), [
      barSnapshot({other: {bar: 'kept', baz: 'old'}}),
      barSnapshot({other: {baz: 'new'}}),
    ]);

    expect(turn.response.activities[0].metadata).toEqual({other: {bar: 'kept', baz: 'new'}});
  });

  it('still replaces an entry that is no announcement by a value that is no record', () => {
    const turn = foldActivities(createTurn('t1', {}), [
      barSnapshot({other: {bar: ['selectAction']}}),
      barSnapshot({other: 'replaced'}),
    ]);

    expect(turn.response.activities[0].metadata).toEqual({other: 'replaced'});
  });
});

describe('fold surface derivation', () => {
  it('exposes an empty surfaces list for a turn with no surface-bearing activities', () => {
    const turn = foldActivities(createTurn('t1', {prompt: 'hi'}), [textMessageStart, runFinished]);

    expect(turn.response.surfaces).toEqual([]);
  });

  it('computes surfaceId and rootComponentType once while folding', () => {
    const turn = foldActivities(createTurn('t1', {}), [
      surfaceSnapshot([surfaceMessage('ui-1', 'CommerceSearch')]),
      runFinished,
    ]);

    expect(turn.response.surfaces).toEqual([
      {surfaceId: 'ui-1', rootComponentType: 'CommerceSearch', isLoading: false},
    ]);
  });

  it('preserves activity order across multiple surfaces', () => {
    const turn = foldActivities(createTurn('t1', {}), [
      surfaceSnapshot([surfaceMessage('c-1', 'Converse')]),
      surfaceSnapshot([surfaceMessage('ui-2', 'CommerceSearch')]),
    ]);

    expect(turn.response.surfaces).toEqual([
      {surfaceId: 'c-1', rootComponentType: 'Converse', isLoading: false},
      {surfaceId: 'ui-2', rootComponentType: 'CommerceSearch', isLoading: false},
    ]);
  });

  it('re-derives an identical list from response.activities', () => {
    const turn = foldActivities(createTurn('t1', {}), [
      surfaceSnapshot([surfaceMessage('ui-1', 'CommerceSearch')]),
    ]);

    expect(deriveSurfaces(turn.response.activities)).toEqual(turn.response.surfaces);
  });

  it('skips malformed surface messages (missing root component)', () => {
    const turn = foldActivities(createTurn('t1', {}), [
      surfaceSnapshot([
        {
          version: '1.0',
          createSurface: {
            catalogId: 'commerce',
            surfaceId: 'ui-1',
            rootId: 'missing',
            components: [{id: 'other', component: 'CommerceSearch'}],
          },
        },
      ]),
    ]);

    expect(turn.response.surfaces).toEqual([]);
  });

  // Regression (single-identity discovery): feed a REAL single-identity
  // `createSurface` message whose root node carries its identity as a top-level
  // PascalCase `component` discriminant (NO `props.componentType`), exactly as
  // the platform mock emits it. `readSurface`/`deriveSurfaces` must discover the
  // surface as a commerce-search root — the path the prior
  // fixtures (which put the discriminant under `props.componentType`) bypassed,
  // letting a commerce-search surface silently fail discovery and mis-route.
  it('discovers a single-identity commerce-search root by its top-level component discriminant', () => {
    const singleIdentitySurface = {
      version: '1.0',
      createSurface: {
        catalogId: 'commerce',
        surfaceId: 'commerce-search-2',
        components: [
          {
            id: 'root',
            component: 'CommerceSearch',
            sidebarChild: 'facets-1',
            mainChild: 'products-1',
          },
        ],
      },
    };

    const turn = foldActivities(createTurn('t1', {}), [
      surfaceSnapshot([singleIdentitySurface]),
      runFinished,
    ]);

    expect(turn.response.surfaces).toEqual([
      {surfaceId: 'commerce-search-2', rootComponentType: 'CommerceSearch', isLoading: false},
    ]);
    expect(deriveSurfaces(turn.response.activities)).toEqual(turn.response.surfaces);
    expect(
      turn.response.surfaces.some(
        (s) => s.surfaceId === 'commerce-search-2' && s.rootComponentType === 'CommerceSearch'
      )
    ).toBe(true);
  });
});

/**
 * ACTIVITY_SNAPSHOT replace-by-messageId semantics.
 *
 * A snapshot is the latest full version of the content for its `messageId`.
 * When `replace` is set and an activity with the same `messageId` already
 * exists, the fold supersedes it in place rather than appending a duplicate, so
 * a re-emitted surface never leaves a stale entry in `activities` (or in the
 * derived `surfaces`). Matching is by `messageId`, mirroring the sample's
 * `getA2UIMessages` per-activity-id replacement.
 */
const surfaceSnapshotWith = (
  messageId: string,
  replace: boolean,
  messages: unknown[]
): NormalizedStreamEvent =>
  activity({
    type: 'ACTIVITY_SNAPSHOT',
    messageId,
    activityType: 'a2ui-surface',
    content: {messages},
    replace,
  });

describe('fold ACTIVITY_SNAPSHOT replace semantics', () => {
  it('supersedes the activity with the same messageId when replace is true', () => {
    const turn = foldActivities(createTurn('t1', {}), [
      surfaceSnapshotWith('activity-1', false, [surfaceMessage('ui-old', 'CommerceSearch')]),
      surfaceSnapshotWith('activity-1', true, [surfaceMessage('ui-new', 'CommerceSearch')]),
    ]);

    // One activity (replaced in place), carrying the latest payload.
    expect(turn.response.activities).toHaveLength(1);
    expect(turn.response.activities[0].id).toBe('activity-1');
    expect(turn.response.surfaces).toEqual([
      {surfaceId: 'ui-new', rootComponentType: 'CommerceSearch', isLoading: false},
    ]);
  });

  it('routes to the replacement surface, not the stale one', () => {
    const turn = foldActivities(createTurn('t1', {}), [
      surfaceSnapshotWith('activity-1', false, [surfaceMessage('stale', 'CommerceSearch')]),
      surfaceSnapshotWith('activity-1', true, [surfaceMessage('fresh', 'CommerceSearch')]),
    ]);

    expect(turn.response.surfaces).toEqual([
      {surfaceId: 'fresh', rootComponentType: 'CommerceSearch', isLoading: false},
    ]);
  });

  it('preserves the original position when superseding in place', () => {
    const turn = foldActivities(createTurn('t1', {}), [
      surfaceSnapshotWith('activity-1', false, [surfaceMessage('a-old', 'converse')]),
      surfaceSnapshotWith('activity-2', false, [surfaceMessage('b', 'CommerceSearch')]),
      surfaceSnapshotWith('activity-1', true, [surfaceMessage('a-new', 'converse')]),
    ]);

    expect(turn.response.activities.map((a) => a.id)).toEqual(['activity-1', 'activity-2']);
    expect(turn.response.surfaces).toEqual([
      {surfaceId: 'a-new', rootComponentType: 'converse', isLoading: false},
      {surfaceId: 'b', rootComponentType: 'CommerceSearch', isLoading: false},
    ]);
  });

  it('appends distinct messageIds even when replace is true (no false match)', () => {
    const turn = foldActivities(createTurn('t1', {}), [
      surfaceSnapshotWith('activity-1', true, [surfaceMessage('s-1', 'CommerceSearch')]),
      surfaceSnapshotWith('activity-2', true, [surfaceMessage('s-2', 'CommerceSearch')]),
    ]);

    expect(turn.response.activities).toHaveLength(2);
    expect(turn.response.surfaces).toEqual([
      {surfaceId: 's-1', rootComponentType: 'CommerceSearch', isLoading: false},
      {surfaceId: 's-2', rootComponentType: 'CommerceSearch', isLoading: false},
    ]);
  });

  it('appends a same-messageId snapshot when replace is false (append-only fallback)', () => {
    const turn = foldActivities(createTurn('t1', {}), [
      surfaceSnapshotWith('activity-1', false, [surfaceMessage('s-1', 'converse')]),
      surfaceSnapshotWith('activity-1', false, [surfaceMessage('s-2', 'converse')]),
    ]);

    expect(turn.response.activities).toHaveLength(2);
    expect(turn.response.surfaces).toEqual([
      {surfaceId: 's-1', rootComponentType: 'converse', isLoading: false},
      {surfaceId: 's-2', rootComponentType: 'converse', isLoading: false},
    ]);
  });

  it('re-derives an identical surfaces list from activities after a replacement', () => {
    const turn = foldActivities(createTurn('t1', {}), [
      surfaceSnapshotWith('activity-1', false, [surfaceMessage('ui-old', 'CommerceSearch')]),
      surfaceSnapshotWith('activity-1', true, [surfaceMessage('ui-new', 'CommerceSearch')]),
    ]);

    expect(deriveSurfaces(turn.response.activities)).toEqual(turn.response.surfaces);
  });

  const dataModelMessage = (surfaceId: string, path: string, value: unknown) => ({
    version: '1.0',
    updateDataModel: {surfaceId, path, value},
  });

  const activityPayloadMessages = (turn: ReturnType<typeof createTurn>) =>
    turn.response.activities[0].payload['messages'] as unknown[];

  it('carries forward a slice omitted by a later same-messageId replace snapshot', () => {
    // Turn 1 writes product-list + facet; turn 2 (same messageId, replace) carries
    // only the facet slice. The product-list slice must survive.
    const turn = foldActivities(createTurn('t1', {}), [
      surfaceSnapshotWith('update:ui-1', true, [
        dataModelMessage('ui-1', '/state/ui_1_product_list', {products: ['a', 'b']}),
        dataModelMessage('ui-1', '/state/ui_1_facet', {values: ['x']}),
      ]),
      surfaceSnapshotWith('update:ui-1', true, [
        dataModelMessage('ui-1', '/state/ui_1_facet', {values: ['x', 'y', 'z']}),
      ]),
    ]);

    expect(turn.response.activities).toHaveLength(1);
    expect(activityPayloadMessages(turn)).toEqual([
      dataModelMessage('ui-1', '/state/ui_1_product_list', {products: ['a', 'b']}),
      dataModelMessage('ui-1', '/state/ui_1_facet', {values: ['x', 'y', 'z']}),
    ]);
  });

  it('lets a later same-path op override the earlier one without duplicating the path', () => {
    const turn = foldActivities(createTurn('t1', {}), [
      surfaceSnapshotWith('update:ui-1', true, [
        dataModelMessage('ui-1', '/state/ui_1_pagination', {page: 0}),
      ]),
      surfaceSnapshotWith('update:ui-1', true, [
        dataModelMessage('ui-1', '/state/ui_1_pagination', {page: 1}),
      ]),
    ]);

    expect(activityPayloadMessages(turn)).toEqual([
      dataModelMessage('ui-1', '/state/ui_1_pagination', {page: 1}),
    ]);
  });

  it('carries forward a whole-model write without a path that a later snapshot omits', () => {
    const rootWrite = {version: '1.0', updateDataModel: {surfaceId: 'ui-1', value: {state: {}}}};
    const turn = foldActivities(createTurn('t1', {}), [
      surfaceSnapshotWith('update:ui-1', true, [rootWrite]),
      surfaceSnapshotWith('update:ui-1', true, [
        dataModelMessage('ui-1', '/state/ui_1_facet', {values: ['x']}),
      ]),
    ]);

    expect(activityPayloadMessages(turn)).toEqual([
      rootWrite,
      dataModelMessage('ui-1', '/state/ui_1_facet', {values: ['x']}),
    ]);
  });

  it('reads a missing path, "" and "/" as the same whole-model slice', () => {
    const pathless = {version: '1.0', updateDataModel: {surfaceId: 'ui-1', value: {state: {}}}};
    for (const path of ['', '/']) {
      const turn = foldActivities(createTurn('t1', {}), [
        surfaceSnapshotWith('update:ui-1', true, [pathless]),
        surfaceSnapshotWith('update:ui-1', true, [dataModelMessage('ui-1', path, {state: {a: 1}})]),
      ]);

      expect(activityPayloadMessages(turn)).toEqual([
        dataModelMessage('ui-1', path, {state: {a: 1}}),
      ]);
    }
  });

  it('does not let a same-path write on one surface suppress the carry-forward of another surface', () => {
    // Both surfaces write the same path (/state/root) under one messageId. The replace snapshot
    // only re-writes surface ui-2's slice; surface ui-1's same-path slice must still carry forward.
    const turn = foldActivities(createTurn('t1', {}), [
      surfaceSnapshotWith('update:multi', true, [
        dataModelMessage('ui-1', '/state/root', {value: 1}),
        dataModelMessage('ui-2', '/state/root', {value: 2}),
      ]),
      surfaceSnapshotWith('update:multi', true, [
        dataModelMessage('ui-2', '/state/root', {value: 22}),
      ]),
    ]);

    expect(activityPayloadMessages(turn)).toEqual([
      dataModelMessage('ui-1', '/state/root', {value: 1}),
      dataModelMessage('ui-2', '/state/root', {value: 22}),
    ]);
  });

  // A surface created by another activity, updated by this one at overlapping paths: the
  // carried write replays first, so the superseding snapshot's newer write decides the state.
  const createElsewhere = surfaceSnapshotWith('create:ui-1', true, [
    {
      version: '1.0',
      createSurface: {
        catalogId: 'commerce',
        surfaceId: 'ui-1',
        components: [{id: 'root', component: 'ProductCarousel'}],
      },
    },
  ]);

  it('lets a newer whole-model write override a carried /isLoading write', () => {
    const turn = foldActivities(createTurn('t1', {}), [
      createElsewhere,
      surfaceSnapshotWith('update:ui-1', true, [dataModelMessage('ui-1', '/isLoading', true)]),
      surfaceSnapshotWith('update:ui-1', true, [
        dataModelMessage('ui-1', '/', {heading: 'Surfboards'}),
      ]),
    ]);

    expect(turn.response.surfaces).toEqual([
      {surfaceId: 'ui-1', rootComponentType: 'ProductCarousel', isLoading: false},
    ]);
  });

  it('lets a newer /isLoading write override a carried whole-model write', () => {
    const turn = foldActivities(createTurn('t1', {}), [
      createElsewhere,
      surfaceSnapshotWith('update:ui-1', true, [
        dataModelMessage('ui-1', '/', {heading: 'Surfboards', isLoading: true}),
      ]),
      surfaceSnapshotWith('update:ui-1', true, [dataModelMessage('ui-1', '/isLoading', false)]),
    ]);

    expect(turn.response.surfaces).toEqual([
      {surfaceId: 'ui-1', rootComponentType: 'ProductCarousel', isLoading: false},
    ]);
  });

  it('carries forward the prior updateComponents when a later snapshot omits it', () => {
    const updateComponents = {
      version: '1.0',
      updateComponents: {
        surfaceId: 'ui-1',
        components: [{id: 'ui_1_facet', component: 'RegularFacet'}],
      },
    };
    const turn = foldActivities(createTurn('t1', {}), [
      surfaceSnapshotWith('update:ui-1', true, [
        updateComponents,
        dataModelMessage('ui-1', '/state/ui_1_facet', {values: ['x']}),
      ]),
      surfaceSnapshotWith('update:ui-1', true, [
        dataModelMessage('ui-1', '/state/ui_1_facet', {values: ['x', 'y']}),
      ]),
    ]);

    expect(activityPayloadMessages(turn)).toEqual([
      updateComponents,
      dataModelMessage('ui-1', '/state/ui_1_facet', {values: ['x', 'y']}),
    ]);
  });
});

/**
 * Loading placeholder lifecycle.
 *
 * A placeholder is a `createSurface` whose data model declares `isLoading: true`. It ends when the
 * agent deletes the surface, supersedes its activity, or writes `isLoading: false`.
 */
describe('fold loading placeholder lifecycle', () => {
  const loadingSurfaceMessage = (surfaceId: string, rootComponentType: string) => ({
    version: '1.0',
    createSurface: {
      catalogId: 'commerce',
      surfaceId,
      components: [{id: 'root', component: rootComponentType}],
      dataModel: {heading: {value: ''}, products: {items: []}, isLoading: true},
    },
  });

  const deleteSurfaceMessage = (surfaceId: string) => ({
    version: '1.0',
    deleteSurface: {surfaceId},
  });

  const dataModelMessage = (surfaceId: string, path: string, value: unknown) => ({
    version: '1.0',
    updateDataModel: {surfaceId, path, value},
  });

  it('flags a surface whose data model declares isLoading', () => {
    const turn = foldActivities(createTurn('t1', {}), [
      surfaceSnapshotWith('activity-1', true, [loadingSurfaceMessage('skel', 'ProductCarousel')]),
    ]);

    expect(turn.response.surfaces).toEqual([
      {surfaceId: 'skel', rootComponentType: 'ProductCarousel', isLoading: true},
    ]);
  });

  it('removes a placeholder deleted in the snapshot that creates its content', () => {
    const turn = foldActivities(createTurn('t1', {}), [
      surfaceSnapshotWith('activity-1', true, [loadingSurfaceMessage('skel', 'ProductCarousel')]),
      surfaceSnapshotWith('activity-2', true, [
        deleteSurfaceMessage('skel'),
        surfaceMessage('content', 'ProductCarousel'),
      ]),
    ]);

    expect(turn.response.surfaces).toEqual([
      {surfaceId: 'content', rootComponentType: 'ProductCarousel', isLoading: false},
    ]);
    expect(deriveSurfaces(turn.response.activities)).toEqual(turn.response.surfaces);
  });

  it('keeps the content in place when it supersedes the placeholder activity', () => {
    const turn = foldActivities(createTurn('t1', {}), [
      surfaceSnapshotWith('activity-1', true, [loadingSurfaceMessage('skel', 'ProductCarousel')]),
      surfaceSnapshotWith('activity-2', true, [loadingSurfaceMessage('actions', 'NextActionsBar')]),
      surfaceSnapshotWith('activity-1', true, [
        deleteSurfaceMessage('skel'),
        surfaceMessage('content', 'ProductCarousel'),
      ]),
    ]);

    expect(turn.response.surfaces).toEqual([
      {surfaceId: 'content', rootComponentType: 'ProductCarousel', isLoading: false},
      {surfaceId: 'actions', rootComponentType: 'NextActionsBar', isLoading: true},
    ]);
  });

  it('removes an abandoned placeholder', () => {
    const turn = foldActivities(createTurn('t1', {}), [
      surfaceSnapshotWith('activity-1', true, [loadingSurfaceMessage('skel', 'BundleDisplay')]),
      surfaceSnapshotWith('activity-1', true, [deleteSurfaceMessage('skel')]),
    ]);

    expect(turn.response.surfaces).toEqual([]);
  });

  it('ends loading when the data model is rewritten without the flag', () => {
    const turn = foldActivities(createTurn('t1', {}), [
      surfaceSnapshotWith('create:skel', true, [loadingSurfaceMessage('skel', 'ProductCarousel')]),
      surfaceSnapshotWith('update:skel', true, [
        dataModelMessage('skel', '/', {heading: {value: 'Surfboards'}, products: {items: []}}),
      ]),
    ]);

    expect(turn.response.surfaces).toEqual([
      {surfaceId: 'skel', rootComponentType: 'ProductCarousel', isLoading: false},
    ]);
  });

  it('follows a direct /isLoading write', () => {
    const turn = foldActivities(createTurn('t1', {}), [
      surfaceSnapshotWith('create:skel', true, [loadingSurfaceMessage('skel', 'ProductCarousel')]),
      surfaceSnapshotWith('update:skel', true, [dataModelMessage('skel', '/isLoading', false)]),
    ]);

    expect(turn.response.surfaces).toEqual([
      {surfaceId: 'skel', rootComponentType: 'ProductCarousel', isLoading: false},
    ]);
  });

  it.each([
    ['no path', undefined],
    ['an empty path', ''],
  ])('ends loading when the whole data model is rewritten with %s', (_, path) => {
    const turn = foldActivities(createTurn('t1', {}), [
      surfaceSnapshotWith('create:skel', true, [loadingSurfaceMessage('skel', 'ProductCarousel')]),
      surfaceSnapshotWith('update:skel', true, [
        {version: '1.0', updateDataModel: {surfaceId: 'skel', path, value: {products: {}}}},
      ]),
    ]);

    expect(turn.response.surfaces).toEqual([
      {surfaceId: 'skel', rootComponentType: 'ProductCarousel', isLoading: false},
    ]);
  });

  it('does not read an inline data-model key written as a JSON Pointer as the flag', () => {
    const turn = foldActivities(createTurn('t1', {}), [
      surfaceSnapshotWith('activity-1', true, [
        {
          version: '1.0',
          createSurface: {
            catalogId: 'commerce',
            surfaceId: 'skel',
            components: [{id: 'root', component: 'ProductCarousel'}],
            dataModel: {'/isLoading': true},
          },
        },
      ]),
    ]);

    expect(turn.response.surfaces).toEqual([
      {surfaceId: 'skel', rootComponentType: 'ProductCarousel', isLoading: false},
    ]);
  });

  it('ignores a data-model write on a surface the turn has not created', () => {
    const turn = foldActivities(createTurn('t1', {}), [
      surfaceSnapshotWith('create:skel', true, [loadingSurfaceMessage('skel', 'ProductCarousel')]),
      surfaceSnapshotWith('update:other', true, [dataModelMessage('other', '/isLoading', true)]),
    ]);

    expect(turn.response.surfaces).toEqual([
      {surfaceId: 'skel', rootComponentType: 'ProductCarousel', isLoading: true},
    ]);
  });

  it('moves a surface re-created after its deletion to the end', () => {
    const turn = foldActivities(createTurn('t1', {}), [
      surfaceSnapshotWith('activity-1', true, [loadingSurfaceMessage('skel', 'ProductCarousel')]),
      surfaceSnapshotWith('activity-2', true, [surfaceMessage('actions', 'NextActionsBar')]),
      surfaceSnapshotWith('activity-3', true, [
        deleteSurfaceMessage('skel'),
        surfaceMessage('skel', 'ProductCarousel'),
      ]),
    ]);

    expect(turn.response.surfaces).toEqual([
      {surfaceId: 'actions', rootComponentType: 'NextActionsBar', isLoading: false},
      {surfaceId: 'skel', rootComponentType: 'ProductCarousel', isLoading: false},
    ]);
  });

  it('collapses a surface created twice into its latest creation, at the end', () => {
    const turn = foldActivities(createTurn('t1', {}), [
      surfaceSnapshotWith('activity-1', true, [loadingSurfaceMessage('skel', 'ProductCarousel')]),
      surfaceSnapshotWith('activity-2', true, [surfaceMessage('actions', 'NextActionsBar')]),
      surfaceSnapshotWith('activity-3', true, [surfaceMessage('skel', 'ProductCarousel')]),
    ]);

    expect(turn.response.surfaces).toEqual([
      {surfaceId: 'actions', rootComponentType: 'NextActionsBar', isLoading: false},
      {surfaceId: 'skel', rootComponentType: 'ProductCarousel', isLoading: false},
    ]);
  });

  it('ends the data model of a surface the superseding snapshot re-creates', () => {
    const turn = foldActivities(createTurn('t1', {}), [
      surfaceSnapshotWith('activity-1', true, [
        surfaceMessage('s', 'ProductCarousel'),
        dataModelMessage('s', '/isLoading', true),
      ]),
      surfaceSnapshotWith('activity-1', true, [
        deleteSurfaceMessage('s'),
        surfaceMessage('s', 'ProductCarousel'),
      ]),
    ]);

    expect(turn.response.surfaces).toEqual([
      {surfaceId: 's', rootComponentType: 'ProductCarousel', isLoading: false},
    ]);
    expect(
      rendererMessages(turn.response.activities).some((message) => 'updateDataModel' in message)
    ).toBe(false);
  });

  it('carries no write for a surface the superseding snapshot deletes', () => {
    const turn = foldActivities(createTurn('t1', {}), [
      surfaceSnapshotWith('activity-1', true, [
        surfaceMessage('s', 'ProductCarousel'),
        dataModelMessage('s', '/heading', {value: 'Surfboards'}),
      ]),
      surfaceSnapshotWith('activity-1', true, [
        deleteSurfaceMessage('s'),
        surfaceMessage('c', 'ProductCarousel'),
      ]),
    ]);

    expect(turn.response.surfaces).toEqual([
      {surfaceId: 'c', rootComponentType: 'ProductCarousel', isLoading: false},
    ]);
    expect(
      rendererMessages(turn.response.activities).filter(
        (message) => (message['updateDataModel'] as {surfaceId?: string})?.surfaceId === 's'
      )
    ).toEqual([]);
  });

  it('forwards to the renderer a delete for a surface an earlier turn created', () => {
    const earlier = foldActivities(createTurn('t1', {}), [
      surfaceSnapshotWith('activity-0', true, [surfaceMessage('earlier', 'CommerceSearch')]),
    ]);
    const turn = foldActivities(createTurn('t2', {}), [
      surfaceSnapshotWith('activity-1', true, [deleteSurfaceMessage('earlier')]),
    ]);

    expect(turn.response.surfaces).toEqual([]);
    expect(
      rendererMessages([...earlier.response.activities, ...turn.response.activities]).at(-1)
    ).toEqual({version: '1.0', deleteSurface: {surfaceId: 'earlier'}});
  });

  it('reads a data-model write beside a deleteSurface that names no surface', () => {
    const turn = foldActivities(createTurn('t1', {}), [
      surfaceSnapshotWith('create:skel', true, [loadingSurfaceMessage('skel', 'ProductCarousel')]),
      surfaceSnapshotWith('update:skel', true, [
        {
          deleteSurface: {surfaceId: 7},
          updateDataModel: {surfaceId: 'skel', path: '/isLoading', value: false},
        },
      ]),
    ]);

    expect(turn.response.surfaces).toEqual([
      {surfaceId: 'skel', rootComponentType: 'ProductCarousel', isLoading: false},
    ]);
  });

  it('carries the earlier topology when the superseding snapshot creates a surface whose id is no string', () => {
    const topology = {updateComponents: {surfaceId: 7, components: []}};
    const created = {createSurface: {surfaceId: 7, components: []}};

    const turn = foldActivities(createTurn('t1', {}), [
      surfaceSnapshotWith('activity-1', true, [topology]),
      surfaceSnapshotWith('activity-1', true, [created]),
    ]);

    expect(turn.response.activities[0].payload['messages']).toEqual([topology, created]);
  });

  it('ignores data-model writes that do not reach the flag', () => {
    const turn = foldActivities(createTurn('t1', {}), [
      surfaceSnapshotWith('create:skel', true, [loadingSurfaceMessage('skel', 'ProductCarousel')]),
      surfaceSnapshotWith('update:skel', true, [
        dataModelMessage('skel', '/heading', {value: 'Surfboards'}),
      ]),
    ]);

    expect(turn.response.surfaces).toEqual([
      {surfaceId: 'skel', rootComponentType: 'ProductCarousel', isLoading: true},
    ]);
  });
});

/**
 * A2-UI spec errors in surface snapshots, each warned about once, when its snapshot arrives. A
 * surface without a catalog is not one: from A2-UI v1.0 the default catalog is optional.
 */
describe('fold surface spec errors', () => {
  afterEach(() => vi.restoreAllMocks());

  const createSurface = (surfaceId: string, extra: Record<string, unknown> = {}) => ({
    version: '1.0',
    createSurface: {surfaceId, components: [{id: 'root', component: 'ProductCarousel'}], ...extra},
  });

  it('keeps a surface without a catalog, without a warning', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const turn = foldActivities(createTurn('t1', {}), [
      surfaceSnapshotWith('activity-1', true, [
        createSurface('skel', {dataModel: {isLoading: true}}),
      ]),
      surfaceSnapshotWith('activity-2', true, [createSurface('other', {catalogId: 'commerce'})]),
    ]);

    expect(turn.response.surfaces).toEqual([
      {surfaceId: 'skel', rootComponentType: 'ProductCarousel', isLoading: true},
      {surfaceId: 'other', rootComponentType: 'ProductCarousel', isLoading: false},
    ]);
    expect(warn).not.toHaveBeenCalled();
  });

  it('warns once about a surface created again while it still exists', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    foldActivities(createTurn('t1', {}), [
      surfaceSnapshotWith('activity-1', true, [createSurface('s', {catalogId: 'commerce'})]),
      surfaceSnapshotWith('activity-2', true, [createSurface('s', {catalogId: 'commerce'})]),
      surfaceSnapshotWith('activity-3', true, [createSurface('t', {catalogId: 'commerce'})]),
    ]);

    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toContain('"s" re-creates a surface that still exists');
  });

  it('does not warn when a surface is deleted first or its activity is replaced', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    foldActivities(createTurn('t1', {}), [
      surfaceSnapshotWith('activity-1', true, [createSurface('s', {catalogId: 'commerce'})]),
      surfaceSnapshotWith('activity-1', true, [createSurface('s', {catalogId: 'commerce'})]),
      surfaceSnapshotWith('activity-2', true, [
        {version: '1.0', deleteSurface: {surfaceId: 's'}},
        createSurface('s', {catalogId: 'commerce'}),
      ]),
    ]);

    expect(warn).not.toHaveBeenCalled();
  });
});
