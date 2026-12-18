import fc from 'fast-check';
import {describe, expect, it} from 'vitest';
import {restoreSession, serializeSession} from './serialize.js';
import type {SessionStoreState} from './store.js';
import type {Activity, AgentMessage, ToolCall, Turn, TurnStatus} from './types.js';

const CATALOG_ID = 'catalog-1';

/**
 * Serialize/restore round-trip.
 *
 * For any session store state, `restoreSession(serializeSession(s))` preserves:
 * every turn's `id`/`input`/`status`/`error`, every turn's `response.activities`
 * and `response.agent.{messages,toolCalls}`, the session's `state`, and
 * session-level `sessionId`/`sessionToken`/`activeTurnId`.
 *
 * The `streaming` status is deliberately excluded from the generated turns: a
 * mid-stream turn is downgraded to `error` on restore, which is the concern of
 * the streaming→error downgrade round-trip, not this equality round-trip.
 */

const NUM_RUNS = 200;

const jsonRecord = fc.dictionary(
  fc.string({minLength: 1, maxLength: 8}),
  fc.jsonValue({maxDepth: 2})
) as fc.Arbitrary<Record<string, unknown>>;

const activityArbitrary: fc.Arbitrary<Activity> = fc.record({
  id: fc.string({minLength: 1, maxLength: 12}),
  kind: fc.string({minLength: 1, maxLength: 12}),
  replace: fc.boolean(),
  payload: jsonRecord,
});

const agentMessageArbitrary: fc.Arbitrary<AgentMessage> = fc.record({
  content: fc.string({maxLength: 20}),
  role: fc.string({minLength: 1, maxLength: 12}),
});

const toolCallArbitrary: fc.Arbitrary<ToolCall> = fc.record({
  id: fc.string({minLength: 1, maxLength: 12}),
  name: fc.string({minLength: 1, maxLength: 12}),
  args: fc.string({maxLength: 20}),
  status: fc.constantFrom<'calling' | 'completed'>('calling', 'completed'),
});

/**
 * Excludes `'streaming'` on purpose: the streaming → error downgrade is the
 * downgrade round-trip's concern and would break this equality round-trip.
 */
const nonStreamingStatus: fc.Arbitrary<TurnStatus> = fc.constantFrom<TurnStatus>(
  'complete',
  'error'
);

/**
 * Generates a single arbitrary Turn with the given `id`. A `status: 'error'`
 * turn carries an `error` string, a `reason` and maybe an `errorCode` and an `httpStatus`; other
 * statuses omit them. The optional agent facet is present about half the time.
 */
function turnArbitrary(id: string): fc.Arbitrary<Turn> {
  return fc
    .record({
      status: nonStreamingStatus,
      prompt: fc.option(fc.string({maxLength: 20}), {nil: undefined}),
      activities: fc.array(activityArbitrary, {maxLength: 8}),
      agent: fc.option(
        fc.record({
          messages: fc.array(agentMessageArbitrary, {maxLength: 5}),
          toolCalls: fc.array(toolCallArbitrary, {maxLength: 5}),
        }),
        {nil: undefined}
      ),
      error: fc.string({maxLength: 20}),
      reason: fc.constantFrom('cancelled' as const, 'failed' as const),
      errorCode: fc.option(fc.string({minLength: 1, maxLength: 20}), {nil: undefined}),
      httpStatus: fc.option(fc.integer({min: 400, max: 599}), {nil: undefined}),
    })
    .map(({status, prompt, activities, agent, error, reason, errorCode, httpStatus}) => {
      const turn: Turn = {
        id,
        input: prompt === undefined ? {} : {prompt},
        status,
        response: {
          activities,
          surfaces: [],
          ...(agent ? {agent} : {}),
        },
      };
      if (status === 'error') {
        turn.error = error;
        turn.reason = reason;
        if (reason === 'failed' && errorCode !== undefined) {
          turn.errorCode = errorCode;
        }
        if (reason === 'failed' && httpStatus !== undefined) {
          turn.httpStatus = httpStatus;
        }
      }
      return turn;
    });
}

/**
 * Generates an arbitrary session store state: a turn list with unique ids, an
 * `activeTurnId` that is either one of those ids or `undefined`, and optional
 * continuity keys.
 */
const sessionStateArbitrary: fc.Arbitrary<SessionStoreState<Turn>> = fc
  .uniqueArray(fc.string({minLength: 1, maxLength: 12}), {maxLength: 8})
  .chain((ids) =>
    fc.record({
      turns: fc.tuple(...ids.map((id) => turnArbitrary(id))),
      activeTurnId:
        ids.length === 0
          ? fc.constant<string | undefined>(undefined)
          : fc.constantFrom<string | undefined>(...ids, undefined),
      sessionId: fc.option(fc.string({minLength: 1, maxLength: 12}), {nil: undefined}),
      sessionToken: fc.option(fc.string({minLength: 1, maxLength: 12}), {nil: undefined}),
      sessionState: jsonRecord,
    })
  )
  .map(({turns, activeTurnId, sessionId, sessionToken, sessionState}) => {
    const state: SessionStoreState<Turn> = {turns, state: sessionState};
    if (activeTurnId !== undefined) {
      state.activeTurnId = activeTurnId;
    }
    if (sessionId !== undefined) {
      state.sessionId = sessionId;
    }
    if (sessionToken !== undefined) {
      state.sessionToken = sessionToken;
    }
    return state;
  });

describe('serialize/restore round-trip', () => {
  it('preserves every turn id/input/status/error/reason/errorCode/httpStatus across a round-trip', () => {
    fc.assert(
      fc.property(sessionStateArbitrary, (original) => {
        const restored = restoreSession(serializeSession(original, CATALOG_ID), {
          catalogId: CATALOG_ID,
        });

        expect(restored.turns).toHaveLength(original.turns.length);
        original.turns.forEach((turn, index) => {
          const roundTripped = restored.turns[index];
          expect(roundTripped.id).toBe(turn.id);
          expect(roundTripped.input).toEqual(turn.input);
          expect(roundTripped.status).toBe(turn.status);
          expect(roundTripped.error).toBe(turn.error);
          expect(roundTripped.reason).toBe(turn.reason);
          expect(roundTripped.errorCode).toBe(turn.errorCode);
          expect(roundTripped.httpStatus).toBe(turn.httpStatus);
        });
      }),
      {numRuns: NUM_RUNS}
    );
  });

  it('preserves every turn activities and agent facet across a round-trip', () => {
    fc.assert(
      fc.property(sessionStateArbitrary, (original) => {
        const restored = restoreSession(serializeSession(original, CATALOG_ID), {
          catalogId: CATALOG_ID,
        });

        original.turns.forEach((turn, index) => {
          const roundTripped = restored.turns[index];
          expect(roundTripped.response.activities).toEqual(turn.response.activities);
          expect(roundTripped.response.agent).toEqual(turn.response.agent);
        });
      }),
      {numRuns: NUM_RUNS}
    );
  });

  it('reproduces the session state', () => {
    fc.assert(
      fc.property(sessionStateArbitrary, (original) => {
        const restored = restoreSession(serializeSession(original, CATALOG_ID), {
          catalogId: CATALOG_ID,
        });

        expect(restored.state).toEqual(original.state);
      }),
      {numRuns: NUM_RUNS}
    );
  });

  it('preserves session-level continuity keys across a round-trip', () => {
    fc.assert(
      fc.property(sessionStateArbitrary, (original) => {
        const restored = restoreSession(serializeSession(original, CATALOG_ID), {
          catalogId: CATALOG_ID,
        });

        expect(restored.activeTurnId).toBe(original.activeTurnId);
        expect(restored.sessionId).toBe(original.sessionId);
        expect(restored.sessionToken).toBe(original.sessionToken);
      }),
      {numRuns: NUM_RUNS}
    );
  });
});
