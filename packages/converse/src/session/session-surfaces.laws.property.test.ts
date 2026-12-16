import fc from 'fast-check';
import {describe, expect, it} from 'vitest';
import {createTurn, deriveSurfaces} from './fold.js';
import {
  INITIALIZATION,
  abandonedPlaceholderIds,
  deriveSessionSurfaces,
  sessionActivities,
} from './session-surfaces.js';
import type {Activity, SessionInitialization, Turn} from './types.js';

const create = (surfaceId: string) => ({
  version: '1.0',
  createSurface: {
    surfaceId,
    catalogId: 'catalog',
    components: [{id: 'root', component: 'ProductCarousel'}],
  },
});
const remove = (surfaceId: string) => ({version: '1.0', deleteSurface: {surfaceId}});
const placeholder = {
  version: '1.0',
  createSurface: {
    surfaceId: 'skeleton',
    catalogId: 'catalog',
    components: [{id: 'root', component: 'ProductCarousel'}],
    dataModel: {isLoading: true},
  },
};

function activity(id: string, messages: unknown[], kind = 'a2ui-surface'): Activity {
  return {id, kind, replace: false, payload: {messages}};
}

function turn(id: string, messages: unknown[], status: Turn['status'] = 'complete'): Turn {
  const activities = messages.length ? [activity(`${id}-activity`, messages)] : [];
  return turnWithActivities(id, activities, status);
}

function turnWithActivities(
  id: string,
  activities: Activity[],
  status: Turn['status'] = 'complete'
): Turn {
  const base = createTurn(id, {prompt: id});
  return {
    ...base,
    status,
    response: {...base.response, activities, surfaces: deriveSurfaces(activities)},
  };
}

function initialization(messages: unknown[]): SessionInitialization | undefined {
  return messages.length
    ? {status: 'complete', activities: [activity('initialization', messages)]}
    : undefined;
}

const operation = fc.record({
  run: fc.integer({min: 0, max: 3}),
  surfaceId: fc.constantFrom('surface-a', 'surface-b', 'surface-c'),
  kind: fc.constantFrom('create', 'delete'),
});

describe('session surface lifecycle laws (ADR-018)', () => {
  it('has no activities when neither initialization nor turns exist', () => {
    expect(sessionActivities({turns: []})).toEqual([]);
  });

  it('keeps the live surfaces and their first live-run owners in activity-log order', () => {
    fc.assert(
      fc.property(fc.array(operation, {minLength: 1, maxLength: 40}), (operations) => {
        const byRun = Array.from({length: 4}, (_, run) =>
          operations.filter((operation) => operation.run === run)
        );
        const runMessages = byRun.map((runOperations) =>
          runOperations.map(({kind, surfaceId}) =>
            kind === 'create' ? create(surfaceId) : remove(surfaceId)
          )
        );
        const turns = runMessages
          .slice(1)
          .map((messages, index) => turn(`t${index + 1}`, messages));
        const init = initialization(runMessages[0]);
        const runs = {
          turns,
          ...(init && {initialization: init}),
        };

        const owners = new Map<string, string | undefined>();
        const live = new Map<string, true>();
        for (const [runIndex, runOperations] of byRun.entries()) {
          for (const {kind, surfaceId} of runOperations) {
            if (kind === 'delete') {
              owners.delete(surfaceId);
              live.delete(surfaceId);
            } else {
              if (!live.has(surfaceId)) {
                owners.set(surfaceId, runIndex === 0 ? undefined : `t${runIndex}`);
              }
              live.delete(surfaceId);
              live.set(surfaceId, true);
            }
          }
        }

        const view = deriveSessionSurfaces(runs);
        const expectedTurnSurfaces = turns.map((candidate) =>
          [...live.keys()].filter((surfaceId) => owners.get(surfaceId) === candidate.id)
        );

        expect(view.surfaces.map(({surfaceId}) => surfaceId)).toEqual([...live.keys()]);
        expect([...view.ownerTurnIds]).toEqual(
          [...owners].filter(([, owner]) => owner !== undefined)
        );
        expect(
          view.turns.map(({response}) => response.surfaces.map(({surfaceId}) => surfaceId))
        ).toEqual(expectedTurnSurfaces);
      }),
      {numRuns: 100}
    );
  });

  it('shows loading placeholders only while their creating run streams, unless already abandoned', () => {
    const status = fc.constantFrom<Turn['status']>('streaming', 'complete', 'error');
    fc.assert(
      fc.property(status, (status) => {
        const runs = {turns: [turn('t1', [placeholder], status)]};
        const target = {kind: 'turn', turnId: 't1'} as const;
        const abandoned = abandonedPlaceholderIds(runs, target);
        const view = deriveSessionSurfaces(runs, target, abandoned);
        const expectedAbandoned = status === 'streaming' ? [] : ['skeleton'];
        const expectedVisible = status === 'streaming' ? ['skeleton'] : [];

        expect([...abandoned]).toEqual(expectedAbandoned);
        expect(view.surfaces.map(({surfaceId}) => surfaceId)).toEqual(expectedVisible);
      }),
      {numRuns: 30}
    );
  });

  it('does not abandon a placeholder while its turn streams', () => {
    const runs = {turns: [turn('t1', [placeholder], 'streaming')]};

    expect([...abandonedPlaceholderIds(runs, {kind: 'turn', turnId: 't1'})]).toEqual([]);
  });

  it("abandons only the target turn's loading placeholders", () => {
    const otherPlaceholder = {
      ...placeholder,
      createSurface: {...placeholder.createSurface, surfaceId: 'other-skeleton'},
    };
    const runs = {
      turns: [turn('t1', [placeholder], 'complete'), turn('t2', [otherPlaceholder], 'complete')],
    };

    expect([...abandonedPlaceholderIds(runs, {kind: 'turn', turnId: 't1'})]).toEqual(['skeleton']);
  });

  it('marks only restored live surfaces read-only', () => {
    const ordinary = turn('t1', [create('ordinary')]);
    const restored = turn('t2', [create('restored')]);
    const view = deriveSessionSurfaces(
      {turns: [ordinary, restored]},
      undefined,
      undefined,
      new Set(restored.response.activities)
    );

    expect(view.surfaces.map(({surfaceId, readOnly}) => [surfaceId, readOnly ?? false])).toEqual([
      ['ordinary', false],
      ['restored', true],
    ]);
    expect([...view.readOnlySurfaceIds]).toEqual(['restored']);
  });

  it('tracks a completed initialization placeholder as abandoned', () => {
    const init = initialization([placeholder]);

    expect([...abandonedPlaceholderIds({turns: [], initialization: init}, INITIALIZATION)]).toEqual(
      ['skeleton']
    );
  });

  it('ignores malformed surface IDs and lifecycle-like messages from other activity types', () => {
    const malformed = {
      version: '1.0',
      createSurface: {
        surfaceId: 7,
        catalogId: 'catalog',
        components: [{id: 'root', component: 'Card'}],
      },
    };
    const unrelated = activity('unrelated', [create('not-a-surface')], 'tool');
    const view = deriveSessionSurfaces({
      turns: [
        turnWithActivities('t1', [
          activity('malformed', [malformed, null, 'not-a-message', []]),
          unrelated,
        ]),
      ],
    });

    expect(view.surfaces).toEqual([]);
    expect(view.ownerTurnIds.size).toBe(0);
  });

  it('clears read-only state when a restored surface is deleted', () => {
    const restored = turn('t1', [create('answer')]);
    const deleted = turn('t2', [remove('answer')]);
    const view = deriveSessionSurfaces(
      {turns: [restored, deleted]},
      undefined,
      undefined,
      new Set(restored.response.activities)
    );

    expect(view.readOnlySurfaceIds.has('answer')).toBe(false);
  });

  it('treats a missing target turn as absent and only reads the requested turn status', () => {
    const runs = {
      turns: [turn('t1', [placeholder], 'complete'), turn('t2', [placeholder], 'streaming')],
    };

    expect([...abandonedPlaceholderIds(runs, {kind: 'turn', turnId: 'missing'})]).toEqual([]);
    expect([...abandonedPlaceholderIds(runs, {kind: 'turn', turnId: 't2'})]).toEqual([]);
  });
});
