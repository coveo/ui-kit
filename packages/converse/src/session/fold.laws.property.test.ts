import fc from 'fast-check';
import {afterEach, beforeEach, describe, expect, it, type MockInstance, vi} from 'vitest';
import type {NormalizedStreamEvent} from '@/src/internal/api/protocol/stream-types.js';
import {announcementReader, latestAnnouncement} from './announced-actions.js';
import {
  createTurn,
  deriveSurfaces,
  foldActivities,
  foldActivity,
  foldInitialization,
  runOutcome,
} from './fold.js';
import type {
  Activity,
  DiscoveredSurface,
  SessionInitialization,
  StoredTurn,
  Turn,
  TurnAgent,
} from './types.js';

/**
 * The fold's executable specification.
 *
 * Each `describe` block below states one rule from an ADR or from the fold's TSDoc as a law, and
 * fast-check checks it against random event streams. The rules come from:
 *
 * - ADR-015 (surface and route derivation): `response.surfaces` is a projection derived from
 *   `response.activities`, by the A2-UI surface lifecycle the `deriveSurfaces` TSDoc describes.
 * - ADR-019 (turn-opening actions) and ADR-020 (concurrent actions): a superseding snapshot merges
 *   its `metadata` by entry, an announcement by surface, and a malformed announcement leaves the
 *   earlier one as it is.
 * - The fold's TSDoc: it is pure, it supersedes a same-`messageId` replace snapshot in place, it
 *   merges an incremental snapshot onto the one it supersedes, it streams agent messages and tool
 *   calls, and it maps the run's lifecycle events onto the turn's status.
 *
 * A law's oracle is the rule as written, not the code: when a law needs a small model (such as the
 * surface lifecycle), the model is written from the rule's text.
 */

const NUM_RUNS = 200;

const event = (value: Record<string, unknown>): NormalizedStreamEvent =>
  value as NormalizedStreamEvent;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/* ------------------------------------------------------------------------------------------------
 * Generators
 * --------------------------------------------------------------------------------------------- */

/** fast-check builds records without a prototype; the fold sees plain JSON objects. */
const plain = <T>(arbitrary: fc.Arbitrary<T>): fc.Arbitrary<T> =>
  arbitrary.map((value) => structuredClone(value));

/** Few ids, so that snapshots, surfaces and tool calls collide often. */
const surfaceId = fc.constantFrom('s1', 's2', 's3');
const messageId = fc.constantFrom('m1', 'm2', '');
const toolCallId = fc.constantFrom('t1', 't2');
const text = fc.string({maxLength: 6});
const junk = fc.oneof(
  fc.constant(null),
  fc.constant(undefined),
  fc.integer(),
  fc.string({maxLength: 4}),
  fc.array(fc.integer(), {maxLength: 2}),
  fc.constant({})
);

const rootNode = fc.record({
  id: fc.constant('root'),
  component: fc.constantFrom('Card', 'CommerceSearch'),
});
const componentNode = fc.oneof(
  {weight: 4, arbitrary: rootNode},
  {
    weight: 2,
    arbitrary: fc.record({id: fc.constantFrom('a', 'b'), component: fc.constant('Text')}),
  },
  {
    weight: 1,
    arbitrary: fc.record({
      id: fc.constant('root'),
      component: fc.oneof(fc.constant(''), fc.integer()),
    }),
  },
  {weight: 1, arbitrary: fc.record({id: fc.constant('root')})},
  {weight: 1, arbitrary: junk}
);
const loadingModel = fc.oneof(
  fc.record({isLoading: fc.oneof(fc.boolean(), fc.constant('true'))}),
  fc.record({other: fc.boolean()}),
  fc.constant({'/isLoading': true}),
  junk
);

const createSurfaceMessage = fc.record(
  {
    createSurface: fc.oneof(
      {
        weight: 6,
        arbitrary: fc.record(
          {
            surfaceId,
            catalogId: fc.constant('catalog'),
            components: fc.array(componentNode, {maxLength: 3}),
            dataModel: loadingModel,
          },
          {requiredKeys: ['surfaceId', 'components']}
        ),
      },
      {
        weight: 1,
        arbitrary: fc.record({
          surfaceId: fc.constantFrom('', 7),
          components: fc.array(rootNode, {maxLength: 1}),
        }),
      },
      {weight: 1, arbitrary: fc.record({surfaceId, components: junk})},
      {weight: 1, arbitrary: junk}
    ),
  },
  {requiredKeys: ['createSurface']}
);
const deleteSurfaceMessage = fc.record({
  deleteSurface: fc.oneof(
    {weight: 4, arbitrary: fc.record({surfaceId})},
    {weight: 1, arbitrary: fc.record({surfaceId: fc.constant(7)})},
    {weight: 1, arbitrary: junk}
  ),
});
const dataModelPath = fc.constantFrom(undefined, '', '/', '/isLoading', '/query', 7);
const updateDataModelMessage = fc.record({
  updateDataModel: fc.oneof(
    {
      weight: 6,
      arbitrary: fc
        .record({
          surfaceId: fc.oneof(
            {weight: 6, arbitrary: surfaceId},
            {weight: 1, arbitrary: fc.integer()}
          ),
          path: dataModelPath,
          value: fc.oneof(fc.boolean(), loadingModel),
        })
        .map(({path, ...rest}) => (path === undefined ? rest : {...rest, path})),
    },
    {weight: 1, arbitrary: junk}
  ),
});
const updateComponentsMessage = fc.record({
  updateComponents: fc.oneof(
    {
      weight: 4,
      arbitrary: fc.record({surfaceId, components: fc.array(componentNode, {maxLength: 2})}),
    },
    {weight: 1, arbitrary: fc.record({surfaceId: fc.constant(7), components: fc.constant([])})},
    {weight: 1, arbitrary: fc.record({components: fc.constant([])})},
    {weight: 1, arbitrary: junk}
  ),
});
const singleOperation = fc.oneof(
  {weight: 3, arbitrary: createSurfaceMessage},
  {weight: 2, arbitrary: deleteSurfaceMessage},
  {weight: 3, arbitrary: updateDataModelMessage},
  {weight: 2, arbitrary: updateComponentsMessage}
);
/** A2-UI sends one operation per message; the fold reads one that holds two in a fixed order. */
const surfaceMessage = fc.oneof(
  {weight: 10, arbitrary: singleOperation},
  {
    weight: 1,
    arbitrary: fc.tuple(singleOperation, singleOperation).map(([a, b]) => ({...a, ...b})),
  },
  {weight: 1, arbitrary: junk}
);
const surfaceMessages = plain(fc.array(surfaceMessage, {maxLength: 6}));

/** The `turnOpeningActions` entry of one surface: well-formed, revoking, or malformed. */
const turnOpeningEntry = fc.oneof(
  fc.array(fc.constantFrom('selectAction', 'selectSearchOption'), {maxLength: 2}),
  fc.constant(['selectAction', 3]),
  junk
);
/** The `concurrentActions` entry of one surface: well-formed (cached, plain, log-only) or malformed. */
const concurrentEntry = fc.oneof(
  fc.dictionary(
    fc.constantFrom('fetch', 'click'),
    fc.oneof(
      fc.constant({}),
      fc.record({
        cache: fc.record({
          ttlMs: fc.oneof(
            fc.constant(1000),
            fc.constant(0),
            fc.constant(Infinity),
            fc.constant('1')
          ),
        }),
      }),
      fc.record({logOnly: fc.oneof(fc.boolean(), fc.constant('yes'))}),
      fc.record({logOnly: fc.constant(true), cache: junk}),
      junk
    ),
    {maxKeys: 2}
  ),
  junk
);
const announcement = (entry: fc.Arbitrary<unknown>) =>
  fc.oneof(
    {weight: 5, arbitrary: fc.dictionary(surfaceId, entry, {maxKeys: 2})},
    {weight: 1, arbitrary: junk}
  );
const eventMetadata = fc.oneof(
  {weight: 2, arbitrary: fc.constant(undefined)},
  {
    weight: 6,
    arbitrary: fc.record(
      {
        turnOpeningActions: announcement(turnOpeningEntry),
        concurrentActions: announcement(concurrentEntry),
        trace: fc.oneof(fc.dictionary(fc.constantFrom('a', 'b'), fc.integer(), {maxKeys: 2}), junk),
      },
      {requiredKeys: []}
    ),
  },
  {
    weight: 1,
    arbitrary: fc.oneof(
      fc.constant(null),
      fc.array(fc.integer(), {maxLength: 1}),
      fc.string({maxLength: 3})
    ),
  }
);

const snapshotEvent = plain(
  fc
    .record(
      {
        messageId,
        activityType: fc.oneof(
          {weight: 4, arbitrary: fc.constant('a2ui-surface')},
          {weight: 1, arbitrary: fc.constant('other')}
        ),
        content: fc.oneof(
          {weight: 6, arbitrary: fc.record({messages: surfaceMessages})},
          {weight: 1, arbitrary: fc.record({messages: junk, extra: fc.integer()})}
        ),
        replace: fc.oneof(fc.boolean(), fc.constant('true')),
        metadata: eventMetadata,
      },
      {requiredKeys: ['content']}
    )
    .map((fields) => event({type: 'ACTIVITY_SNAPSHOT', ...fields}))
);

const agentEvent = fc.oneof(
  fc.record(
    {type: fc.constant('TEXT_MESSAGE_START'), role: fc.constantFrom('assistant', 'user')},
    {requiredKeys: ['type']}
  ),
  fc.record({type: fc.constant('TEXT_MESSAGE_CONTENT'), delta: text}),
  fc.record({type: fc.constant('TEXT_MESSAGE_END')}),
  fc.record({
    type: fc.constant('TOOL_CALL_START'),
    toolCallId,
    toolCallName: fc.constantFrom('search', 'cart'),
  }),
  fc.record({type: fc.constant('TOOL_CALL_ARGS'), toolCallId, delta: text}),
  fc.record({type: fc.constant('TOOL_CALL_END'), toolCallId}),
  fc.record({type: fc.constant('TOOL_CALL_RESULT'), toolCallId, content: text})
);

const lifecycleEvent = fc.oneof(
  fc.record(
    {
      type: fc.constant('RUN_STARTED'),
      turnId: fc.oneof(fc.constantFrom('server-1', 'server-2', ''), fc.integer()),
    },
    {requiredKeys: ['type']}
  ),
  fc.record({type: fc.constant('turn_started')}),
  fc.record({type: fc.constant('CUSTOM'), name: text}),
  fc.record({type: fc.constant('RUN_FINISHED')}),
  fc.record({type: fc.constant('turn_complete')}),
  fc.record(
    {
      type: fc.constant('RUN_ERROR'),
      message: fc.constantFrom('', 'boom'),
      code: fc.oneof(fc.constantFrom('', 'AGENT:UPSTREAM_TIMEOUT', 'X'), fc.integer()),
    },
    {requiredKeys: ['type']}
  ),
  fc.record(
    {
      type: fc.constant('error'),
      error: fc.oneof(
        fc.record({message: fc.oneof(text, fc.integer(), fc.constant(undefined))}),
        fc.constant({}),
        junk
      ),
    },
    {requiredKeys: ['type']}
  ),
  fc.record({type: fc.constantFrom('REASONING_START', 'STATE_DELTA', 'surprise'), payload: junk})
);

const anyEvent: fc.Arbitrary<NormalizedStreamEvent> = plain(
  fc.oneof(
    {weight: 4, arbitrary: agentEvent},
    {weight: 3, arbitrary: lifecycleEvent},
    {weight: 4, arbitrary: snapshotEvent}
  ) as fc.Arbitrary<NormalizedStreamEvent>
);
const events = fc.array(anyEvent, {maxLength: 25});

/** A turn somewhere in its life: any input, status and outcome, before or after some events. */
const initialTurn: fc.Arbitrary<StoredTurn> = fc
  .record({
    id: fc.constantFrom('turn-1', 'turn-2'),
    prompt: fc.option(text, {nil: undefined}),
    status: fc.constantFrom('streaming', 'complete', 'error'),
    error: fc.option(fc.constant('earlier failure'), {nil: undefined}),
    reason: fc.option(fc.constantFrom('cancelled', 'failed'), {nil: undefined}),
    errorCode: fc.option(fc.constant('EARLIER'), {nil: undefined}),
    serverTurnId: fc.option(fc.constant('server-0'), {nil: undefined}),
    prefix: fc.array(anyEvent, {maxLength: 6}),
  })
  .map(({id, prompt, status, prefix, ...outcome}) => {
    const turn: StoredTurn = {
      ...foldActivities(createTurn(id, prompt === undefined ? {} : {prompt}), prefix),
      status: status as Turn['status'],
      ...runOutcome(outcome as Pick<Turn, 'error' | 'reason' | 'errorCode'>),
    };
    if (outcome.serverTurnId !== undefined) {
      turn.serverTurnId = outcome.serverTurnId;
    }
    return turn;
  });

/* ------------------------------------------------------------------------------------------------
 * Small models, each written from the rule it checks
 * --------------------------------------------------------------------------------------------- */

const SURFACE_KIND = 'a2ui-surface';

/**
 * The A2-UI surface lifecycle of the `deriveSurfaces` TSDoc, replayed in stream order: a
 * well-formed `createSurface` (non-empty id, a `root` node whose `component` is a non-empty string)
 * creates the surface at the end of the list, `deleteSurface` removes it, and `isLoading` follows
 * the creation's data model, then each whole-model or `/isLoading` write.
 */
function specSurfaces(activities: readonly Activity[]): DiscoveredSurface[] {
  let live: DiscoveredSurface[] = [];
  const messages = activities
    .filter((activity) => activity.kind === SURFACE_KIND)
    .flatMap((activity) =>
      Array.isArray(activity.payload['messages']) ? activity.payload['messages'] : []
    );
  for (const message of messages) {
    if (!isRecord(message)) {
      continue;
    }
    const created = message['createSurface'];
    if (
      isRecord(created) &&
      typeof created['surfaceId'] === 'string' &&
      created['surfaceId'] !== '' &&
      Array.isArray(created['components'])
    ) {
      const root = created['components'].find((node) => isRecord(node) && node['id'] === 'root');
      if (isRecord(root) && typeof root['component'] === 'string' && root['component'] !== '') {
        const id = created['surfaceId'];
        const model = created['dataModel'];
        live = [
          ...live.filter((surface) => surface.surfaceId !== id),
          {
            surfaceId: id,
            rootComponentType: root['component'],
            isLoading: isRecord(model) && model['isLoading'] === true,
          },
        ];
        continue;
      }
    }
    const deleted = message['deleteSurface'];
    if (isRecord(deleted) && typeof deleted['surfaceId'] === 'string') {
      live = live.filter((surface) => surface.surfaceId !== deleted['surfaceId']);
      continue;
    }
    const write = message['updateDataModel'];
    if (!isRecord(write)) {
      continue;
    }
    const path = write['path'];
    const value = write['value'];
    const loading =
      path === undefined || path === '' || path === '/'
        ? isRecord(value) && value['isLoading'] === true
        : path === '/isLoading'
          ? value === true
          : undefined;
    if (loading !== undefined) {
      live = live.map((surface) =>
        surface.surfaceId === write['surfaceId'] ? {...surface, isLoading: loading} : surface
      );
    }
  }
  return live;
}

/** The agent facet the fold's TSDoc describes: messages and tool calls, streamed by delta. */
function specAgent(
  start: TurnAgent | undefined,
  stream: readonly NormalizedStreamEvent[]
): TurnAgent | undefined {
  let agent = start && {messages: [...start.messages], toolCalls: [...start.toolCalls]};
  const ensure = () => (agent ??= {messages: [], toolCalls: []});
  for (const raw of stream as unknown as Record<string, string>[]) {
    switch (raw.type) {
      case 'TEXT_MESSAGE_START':
        ensure().messages.push({content: '', role: raw.role ?? 'assistant'});
        break;
      case 'TEXT_MESSAGE_CONTENT': {
        const {messages} = ensure();
        if (messages.length > 0) {
          const last = messages[messages.length - 1];
          messages[messages.length - 1] = {...last, content: last.content + raw.delta};
        }
        break;
      }
      case 'TOOL_CALL_START':
        ensure().toolCalls.push({
          id: raw.toolCallId,
          name: raw.toolCallName,
          args: '',
          status: 'calling',
        });
        break;
      case 'TOOL_CALL_ARGS':
        ensure().toolCalls = agent!.toolCalls.map((call) =>
          call.id === raw.toolCallId ? {...call, args: call.args + raw.delta} : call
        );
        break;
      case 'TOOL_CALL_RESULT':
        ensure().toolCalls = agent!.toolCalls.map((call) =>
          call.id === raw.toolCallId ? {...call, result: raw.content, status: 'completed'} : call
        );
        break;
    }
  }
  return agent;
}

/** How the run's lifecycle events set the status, error, reason, code and server turn id. */
function specRun(
  start: StoredTurn,
  stream: readonly NormalizedStreamEvent[],
  keepServerTurnId: boolean
) {
  const run: Pick<StoredTurn, 'status' | 'error' | 'reason' | 'errorCode' | 'serverTurnId'> = {
    status: start.status,
    ...runOutcome(start),
    ...(start.serverTurnId === undefined ? {} : {serverTurnId: start.serverTurnId}),
  };
  for (const raw of stream as unknown as Record<string, unknown>[]) {
    if (raw.type === 'RUN_FINISHED' || raw.type === 'turn_complete') {
      run.status = 'complete';
    } else if (raw.type === 'RUN_ERROR') {
      run.status = 'error';
      run.reason = 'failed';
      run.error =
        typeof raw.message === 'string' && raw.message !== ''
          ? raw.message
          : 'An error occurred during the turn.';
      if (typeof raw.code === 'string' && raw.code !== '') {
        run.errorCode = raw.code;
      }
    } else if (raw.type === 'error') {
      run.status = 'error';
      run.reason = 'failed';
      run.error =
        isRecord(raw.error) && 'message' in raw.error
          ? String(raw.error['message'])
          : 'A gateway error occurred.';
    } else if (
      raw.type === 'RUN_STARTED' &&
      keepServerTurnId &&
      typeof raw.turnId === 'string' &&
      raw.turnId !== ''
    ) {
      run.serverTurnId = raw.turnId;
    }
  }
  return run;
}

/**
 * Supersession by `messageId` (the `Activity.id` and `TurnResponse.activities` TSDoc): a snapshot
 * whose `replace` is `true` and whose non-empty id matches an earlier activity takes its slot;
 * any other snapshot appends. Each slot reports the id, kind and replace flag of its latest snapshot.
 */
function specSlots(start: readonly Activity[], stream: readonly NormalizedStreamEvent[]) {
  const slots = start.map(({id, kind, replace}) => ({id, kind, replace}));
  for (const raw of stream as unknown as Record<string, unknown>[]) {
    if (raw.type !== 'ACTIVITY_SNAPSHOT') {
      continue;
    }
    const slot = {
      id: typeof raw.messageId === 'string' ? raw.messageId : '',
      kind: typeof raw.activityType === 'string' ? raw.activityType : '',
      replace: raw.replace === true,
    };
    const index =
      slot.replace && slot.id !== '' ? slots.findIndex((existing) => existing.id === slot.id) : -1;
    if (index === -1) {
      slots.push(slot);
    } else {
      slots[index] = slot;
    }
  }
  return slots;
}

/* ------------------------------------------------------------------------------------------------
 * Laws
 * --------------------------------------------------------------------------------------------- */

describe('fold laws', () => {
  describe('purity (fold TSDoc: "returning a new turn without mutating the input")', () => {
    it('never mutates a turn it folds over, at any step', () => {
      fc.assert(
        fc.property(initialTurn, events, (start, stream) => {
          let turn = start;
          for (const next of stream) {
            const before = structuredClone(turn);
            const folded = foldActivity(turn, next, {keepServerTurnId: true});
            expect(turn).toStrictEqual(before);
            expect(folded).not.toBe(turn);
            expect(folded.response).not.toBe(turn.response);
            turn = folded;
          }
        }),
        {numRuns: NUM_RUNS}
      );
    });

    it('keeps the id and input, and changes nothing for an event it does not fold', () => {
      const inert = fc.oneof(
        fc.record({
          type: fc.constantFrom(
            'TEXT_MESSAGE_END',
            'TOOL_CALL_END',
            'CUSTOM',
            'turn_started',
            'REASONING_START',
            'surprise'
          ),
        }),
        fc.record({type: fc.constant('RUN_STARTED'), turnId: fc.constant('server-9')})
      );
      fc.assert(
        fc.property(initialTurn, fc.array(inert, {maxLength: 4}), (start, stream) => {
          const turn = foldActivities(start, stream as NormalizedStreamEvent[]);
          expect(turn).toStrictEqual(start);
        }),
        {numRuns: NUM_RUNS}
      );
    });
  });

  describe('agent facet (fold TSDoc; TurnResponse.agent is present only when an agent answered)', () => {
    it('streams messages and tool calls by delta, and adds the facet on the first agent event', () => {
      fc.assert(
        fc.property(initialTurn, events, (start, stream) => {
          const turn = foldActivities(start, stream);
          const expected = specAgent(start.response.agent, stream);
          if (expected === undefined) {
            expect(turn.response).not.toHaveProperty('agent');
          } else {
            expect(turn.response.agent).toStrictEqual(expected);
          }
        }),
        {numRuns: NUM_RUNS}
      );
    });
  });

  describe('run lifecycle (fold TSDoc; Turn.error and Turn.errorCode TSDoc)', () => {
    it('maps terminal events onto status, error, reason and code, and keeps a server turn id only when asked', () => {
      fc.assert(
        fc.property(initialTurn, events, fc.boolean(), (start, stream, keepServerTurnId) => {
          const turn = foldActivities(start, stream, {keepServerTurnId});
          const {id, input, response, ...run} = turn;
          expect({id, input}).toStrictEqual({id: start.id, input: start.input});
          expect(response).toBeDefined();
          expect(run).toStrictEqual(specRun(start, stream, keepServerTurnId));
        }),
        {numRuns: NUM_RUNS}
      );
    });

    it('never keeps a server turn id by default', () => {
      fc.assert(
        fc.property(events, (stream) => {
          expect(foldActivities(createTurn('t', {}), stream)).not.toHaveProperty('serverTurnId');
        }),
        {numRuns: NUM_RUNS}
      );
    });
  });

  describe('supersession by messageId (Activity.id, Activity.replace and TurnResponse.activities TSDoc)', () => {
    it('lets a replace snapshot with a known non-empty id take its slot, and appends every other one', () => {
      fc.assert(
        fc.property(initialTurn, events, (start, stream) => {
          const turn = foldActivities(start, stream);
          expect(
            turn.response.activities.map(({id, kind, replace}) => ({id, kind, replace}))
          ).toStrictEqual(specSlots(start.response.activities, stream));
        }),
        {numRuns: NUM_RUNS}
      );
    });

    it('stores an appended snapshot as it came: its content as payload, its metadata only when a record', () => {
      fc.assert(
        fc.property(snapshotEvent, (snapshot) => {
          const raw = snapshot as unknown as Record<string, unknown>;
          const [activity] = foldActivity(createTurn('t', {}), snapshot).response.activities;
          expect(activity.payload).toBe(raw.content);
          if (isRecord(raw.metadata)) {
            expect(activity.metadata).toBe(raw.metadata);
          } else {
            expect(activity).not.toHaveProperty('metadata');
          }
        }),
        {numRuns: NUM_RUNS}
      );
    });
  });

  describe('surface derivation (ADR-015: a derived projection of activities, never a source of truth)', () => {
    it('derives the surfaces of the A2-UI lifecycle, in creation order, from surface activities only', () => {
      fc.assert(
        fc.property(initialTurn, events, (start, stream) => {
          const {activities} = foldActivities(start, stream).response;
          expect(deriveSurfaces(activities)).toStrictEqual(specSurfaces(activities));
        }),
        {numRuns: NUM_RUNS}
      );
    });

    it('keeps response.surfaces equal to a fresh derivation off response.activities after every event', () => {
      fc.assert(
        fc.property(events, (stream) => {
          let turn: StoredTurn = createTurn('t', {});
          for (const next of stream) {
            turn = foldActivity(turn, next);
            expect(turn.response.surfaces).toStrictEqual(deriveSurfaces(turn.response.activities));
          }
        }),
        {numRuns: NUM_RUNS}
      );
    });

    it('follows the loading flag of the latest whole-model or /isLoading write to a live surface', () => {
      const write = fc.record({
        path: fc.constantFrom(undefined, '', '/', '/isLoading', '/query'),
        value: fc.oneof(fc.boolean(), fc.record({isLoading: fc.boolean()}), fc.constant(null)),
      });
      fc.assert(
        fc.property(fc.boolean(), fc.array(write, {maxLength: 4}), (seeded, writes) => {
          const messages = [
            {
              createSurface: {
                surfaceId: 's1',
                components: [{id: 'root', component: 'Card'}],
                dataModel: {isLoading: seeded},
              },
            },
            ...writes.map(({path, value}) => ({
              updateDataModel: {surfaceId: 's1', value, ...(path === undefined ? {} : {path})},
            })),
          ];
          let expected = seeded;
          for (const {path, value} of writes) {
            if (path === undefined || path === '' || path === '/') {
              expected = isRecord(value) && value['isLoading'] === true;
            } else if (path === '/isLoading') {
              expected = value === true;
            }
          }
          const [surface] = deriveSurfaces([
            {id: 'm', kind: SURFACE_KIND, replace: false, payload: {messages}},
          ]);
          expect(surface.isLoading).toBe(expected);
        }),
        {numRuns: NUM_RUNS}
      );
    });

    it('gives each surface a non-empty, unique id and a non-empty root component type', () => {
      fc.assert(
        fc.property(events, (stream) => {
          const {surfaces} = foldActivities(createTurn('t', {}), stream).response;
          expect(new Set(surfaces.map((surface) => surface.surfaceId)).size).toBe(surfaces.length);
          for (const surface of surfaces) {
            expect(surface.surfaceId).not.toBe('');
            expect(surface.rootComponentType).not.toBe('');
          }
        }),
        {numRuns: NUM_RUNS}
      );
    });
  });

  describe('metadata merge (ADR-019, ADR-020: the latest well-formed announcement for a surface wins)', () => {
    const keys = ['turnOpeningActions', 'concurrentActions'] as const;
    const sameSlot = plain(
      fc.array(
        fc.record({content: fc.constant({}), metadata: eventMetadata}, {requiredKeys: ['content']}),
        {minLength: 1, maxLength: 5}
      )
    );
    const asReplaceSnapshots = (fields: Record<string, unknown>[]) =>
      fields.map((field) =>
        event({
          type: 'ACTIVITY_SNAPSHOT',
          messageId: 'm1',
          activityType: SURFACE_KIND,
          replace: true,
          ...field,
        })
      );

    it('reads, for every surface, the latest well-formed announcement any snapshot of the slot sent', () => {
      fc.assert(
        fc.property(sameSlot, fc.constantFrom(...keys), surfaceId, (fields, key, surface) => {
          const {activities} = foldActivities(
            createTurn('t', {}),
            asReplaceSnapshots(fields)
          ).response;
          const read = announcementReader(key)!;
          let expected: unknown;
          for (const {metadata} of fields) {
            if (isRecord(metadata) && isRecord(metadata[key]) && surface in metadata[key]) {
              expected = read(metadata[key][surface]) ?? expected;
            }
          }
          expect(activities).toHaveLength(1);
          expect(latestAnnouncement(activities, key, surface, read)).toStrictEqual(expected);
        }),
        {numRuns: NUM_RUNS}
      );
    });

    it('merges any other entry as the payload is: record onto record, otherwise the latest value', () => {
      fc.assert(
        fc.property(sameSlot, (fields) => {
          const [activity] = foldActivities(createTurn('t', {}), asReplaceSnapshots(fields))
            .response.activities;
          let expected: Record<string, unknown> | undefined;
          for (const {metadata} of fields) {
            if (!isRecord(metadata)) {
              continue;
            }
            if (!expected) {
              expected = metadata;
              continue;
            }
            const merged: Record<string, unknown> = {...expected};
            for (const [key, value] of Object.entries(metadata)) {
              if (key === 'trace' || !isRecord(merged[key])) {
                merged[key] =
                  isRecord(merged[key]) && isRecord(value) ? {...merged[key], ...value} : value;
              }
            }
            expected = merged;
          }
          const {turnOpeningActions: _t, concurrentActions: _c, ...rest} = activity.metadata ?? {};
          const {turnOpeningActions: _et, concurrentActions: _ec, ...expectedRest} = expected ?? {};
          expect(rest).toStrictEqual(expectedRest);
          expect(activity.metadata === undefined).toBe(expected === undefined);
        }),
        {numRuns: NUM_RUNS}
      );
    });
  });

  describe('incremental snapshot merge (mergeActivityPayload TSDoc)', () => {
    const payload = plain(
      fc.oneof(
        {
          weight: 6,
          arbitrary: fc.record(
            {messages: surfaceMessages, version: fc.integer()},
            {requiredKeys: ['messages']}
          ),
        },
        {weight: 1, arbitrary: fc.record({messages: junk, version: fc.integer()})}
      )
    );

    function sliceKey(message: unknown): string | null {
      if (!isRecord(message) || !isRecord(message['updateDataModel'])) {
        return null;
      }
      const {surfaceId: id, path} = message['updateDataModel'];
      const root = path === undefined || path === '' || path === '/';
      return typeof id === 'string' && (root || typeof path === 'string')
        ? JSON.stringify([id, root ? '' : path])
        : null;
    }
    function targetOf(message: unknown, operation: string): string | null {
      const body = isRecord(message) ? message[operation] : undefined;
      return isRecord(body) && typeof body['surfaceId'] === 'string' ? body['surfaceId'] : null;
    }
    const isComponents = (message: unknown) =>
      isRecord(message) && isRecord(message['updateComponents']);

    function merge(previous: Record<string, unknown>, next: Record<string, unknown>) {
      const turn = foldActivities(createTurn('t', {}), [
        event({
          type: 'ACTIVITY_SNAPSHOT',
          messageId: 'm1',
          activityType: SURFACE_KIND,
          content: previous,
        }),
        event({
          type: 'ACTIVITY_SNAPSHOT',
          messageId: 'm1',
          activityType: SURFACE_KIND,
          content: next,
          replace: true,
        }),
      ]);
      expect(turn.response.activities).toHaveLength(1);
      return turn.response.activities[0].payload;
    }

    it('keeps the superseding payload as it is when either side has no message list', () => {
      fc.assert(
        fc.property(payload, payload, (previous, next) => {
          fc.pre(!Array.isArray(previous['messages']) || !Array.isArray(next['messages']));
          expect(merge(previous, next)).toBe(next);
        }),
        {numRuns: NUM_RUNS}
      );
    });

    it('replays carried messages, then every superseding message in order, and keeps the other keys of next', () => {
      fc.assert(
        fc.property(surfaceMessages, surfaceMessages, fc.integer(), (before, after, version) => {
          const merged = merge({messages: before, version: -1}, {messages: after, version});
          const messages = merged['messages'] as unknown[];
          expect(merged['version']).toBe(version);
          expect(messages.slice(messages.length - after.length)).toStrictEqual(after);
          const carried = messages.slice(0, messages.length - after.length);
          // A message starts or ends one surface: its createSurface's, or else its deleteSurface's.
          const restarted = new Set(
            after.map(
              (message) => targetOf(message, 'createSurface') ?? targetOf(message, 'deleteSurface')
            )
          );
          restarted.delete(null);
          const rewritten = new Set(after.map(sliceKey));

          // The latest earlier topology, unless next sends its own or restarts that surface.
          const priorTopology = before.filter(isComponents).at(-1);
          const carriesTopology =
            priorTopology !== undefined &&
            !after.some(isComponents) &&
            !restarted.has(targetOf(priorTopology, 'updateComponents'));
          // Every earlier data-model slice next does not write again, on a surface next does not restart.
          const carriedWrites = before.filter((message) => {
            const key = sliceKey(message);
            return (
              key !== null &&
              !rewritten.has(key) &&
              !restarted.has(targetOf(message, 'updateDataModel'))
            );
          });
          expect(carried).toStrictEqual([
            ...(carriesTopology ? [priorTopology] : []),
            ...carriedWrites,
          ]);
        }),
        {numRuns: NUM_RUNS}
      );
    });
  });

  describe('initialization (foldInitialization TSDoc: activities and status only)', () => {
    it('folds an event into the initialization as into a turn, keeping no agent facet', () => {
      fc.assert(
        fc.property(initialTurn, anyEvent, (start, next) => {
          const initialization: SessionInitialization = {
            activities: start.response.activities,
            status: start.status,
            ...runOutcome(start),
          };
          const asTurn = foldActivity(
            {
              id: '',
              input: {},
              response: {
                activities: start.response.activities,
                surfaces: deriveSurfaces(start.response.activities),
              },
              status: start.status,
              ...runOutcome(start),
            },
            next
          );
          expect(foldInitialization(initialization, next)).toStrictEqual({
            activities: asTurn.response.activities,
            status: asTurn.status,
            ...runOutcome(asTurn),
          });
        }),
        {numRuns: NUM_RUNS}
      );
    });
  });

  describe('run outcome (runOutcome TSDoc: without the keys it lacks)', () => {
    it('copies exactly the defined error, reason and errorCode', () => {
      fc.assert(
        fc.property(
          fc.record(
            {error: text, reason: fc.constantFrom('cancelled', 'failed'), errorCode: text},
            {requiredKeys: []}
          ),
          (run) => {
            expect(runOutcome(run as Pick<Turn, 'error' | 'reason' | 'errorCode'>)).toStrictEqual({
              ...run,
            });
          }
        ),
        {numRuns: NUM_RUNS}
      );
    });
  });

  describe('spec-error warning (warnSurfaceSpecErrors TSDoc)', () => {
    let warn: MockInstance<typeof console.warn>;
    beforeEach(() => {
      warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    });
    afterEach(() => {
      warn.mockRestore();
    });

    it('warns once per createSurface of a live surface that no deleteSurface or superseded snapshot ended', () => {
      fc.assert(
        fc.property(events, (stream) => {
          warn.mockClear();
          let turn: StoredTurn = createTurn('t', {});
          let expected: string[] = [];
          for (const next of stream) {
            const raw = next as unknown as Record<string, unknown>;
            const content = raw.content as Record<string, unknown> | undefined;
            if (
              raw.type === 'ACTIVITY_SNAPSHOT' &&
              raw.activityType === SURFACE_KIND &&
              Array.isArray(content?.['messages'])
            ) {
              const live = new Set(turn.response.surfaces.map((surface) => surface.surfaceId));
              const superseded =
                raw.replace === true && raw.messageId
                  ? turn.response.activities.find((activity) => activity.id === raw.messageId)
                  : undefined;
              const supersededMessages = superseded?.payload['messages'];
              for (const message of Array.isArray(supersededMessages) ? supersededMessages : []) {
                live.delete(targetOf(message, 'createSurface')!);
              }
              for (const message of content['messages'] as unknown[]) {
                const deleted = targetOf(message, 'deleteSurface');
                const created = targetOf(message, 'createSurface');
                if (deleted !== null) {
                  live.delete(deleted);
                } else if (created !== null) {
                  if (live.has(created)) {
                    expected = [...expected, created];
                  }
                  live.add(created);
                }
              }
            }
            turn = foldActivity(turn, next);
          }
          expect(
            warn.mock.calls.map(
              ([message]: unknown[]) => /createSurface "(.*)" re-creates/.exec(String(message))?.[1]
            )
          ).toStrictEqual(expected);
        }),
        {numRuns: NUM_RUNS}
      );

      function targetOf(message: unknown, operation: string): string | null {
        const body = isRecord(message) ? message[operation] : undefined;
        return isRecord(body) && typeof body['surfaceId'] === 'string' ? body['surfaceId'] : null;
      }
    });
  });
});
