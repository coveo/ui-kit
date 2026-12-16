import fc from 'fast-check';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

type CallResult =
  | {success: true; data: {stream: ReadableStream<Uint8Array>}}
  | {success: false; error: string; status?: number; unsent?: true};

const callMock =
  vi.fn<
    (
      request: unknown,
      configuration: unknown,
      options?: {signal?: AbortSignal}
    ) => Promise<CallResult>
  >();

vi.mock('@/src/internal/api/unified/unified-endpoint-client.js', () => ({
  createUnifiedEndpointClient: () => ({call: callMock}),
}));

import {z} from 'zod/v4';
import type {ContractsSchema} from './contracts.js';
import {createSession, type Session, type SessionConfig} from './create-session.js';

/**
 * The executable specification of a session's request lifecycle (ADR-010, ADR-018).
 *
 * A history of prompts, endpoint answers, stream events, cancels and retries runs against
 * `createSession` with an endpoint the history answers. After each step a model predicts:
 *
 * 1. **One request at a time** (ADR-018, "No client-side queue"): a prompt or retry made while a
 *    request is in flight sends nothing and changes nothing, not even the snapshot object.
 * 2. **The request is observable**: `session.request` is set from the moment a request starts until
 *    it has unwound.
 * 3. **Each run settles once, as its stream says**: `RUN_FINISHED` or `turn_complete` completes the
 *    turn; `RUN_ERROR`, an `error` event, a dropped connection, a rejected request or a stream that
 *    ends without a terminal event fails it; `cancel()` fails a streaming turn as `cancelled`
 *    (ADR-010: the server is authoritative, the client records what it was told).
 * 4. **Retry** re-sends only the last turn, only when it failed, and only while idle.
 * 5. **Session keys** (ADR-018, "adopts the session id and token from its run"): only the lifecycle
 *    events (`RUN_STARTED`, `RUN_FINISHED`, `turn_started`, `turn_complete`, `error`) carry
 *    `conversationSessionId` and `conversationToken`. A new id replaces the old token; the same id
 *    keeps it unless a new token comes.
 * 6. **An id the endpoint never confirmed is dropped** once a request that may have reserved it ends
 *    without its token: one that reached the endpoint, or ended with a 403, 502 or 504, or with no
 *    response at all (`createSessionRuntime`'s comments on `mayHaveReservedSessionId`).
 * 7. **The snapshot** (`useSyncExternalStore` contract): `getSnapshot()` returns the same object until
 *    something it holds changes, and each of its fields is the session's own.
 */

const NUM_RUNS = 100;

const contracts = z.discriminatedUnion('component', [
  z.strictObject({component: z.literal('SessionShell')}),
]) as unknown as ContractsSchema;

const SESSION_ID = '0f8fad5b-d9cb-469f-a165-70867728950e';

function configFor(keys: {sessionId?: string; sessionToken?: string}): SessionConfig {
  return {
    contracts,
    catalogId: 'catalog-1',
    organizationId: 'org-1',
    accessToken: 'token-1',
    agentConfigurationId: 'agent-1',
    trackingId: 'tracking-1',
    navigatorContextProvider: () => ({
      clientId: 'client-1',
      location: null,
      referrer: null,
      userAgent: null,
      language: 'en',
      country: 'US',
      currency: 'USD',
    }),
    initialize: false,
    ...keys,
  };
}

/* ------------------------------------------------------------------------------------------------
 * The endpoint the history answers
 * --------------------------------------------------------------------------------------------- */

const encoder = new TextEncoder();

interface PendingCall {
  resolve: (result: CallResult) => void;
}

interface OpenStream {
  emit(event: Record<string, unknown>): void;
  close(): void;
  error(reason: unknown): void;
}

function createEndpoint() {
  const pending: PendingCall[] = [];
  let open: OpenStream | undefined;
  callMock.mockImplementation(
    (_request, _configuration, options) =>
      new Promise<CallResult>((resolve) => {
        const call = {resolve};
        pending.push(call);
        options?.signal?.addEventListener('abort', () => {
          pending.splice(pending.indexOf(call), 1);
          resolve({success: false, error: 'This operation was aborted'});
        });
      })
  );
  return {
    get pending() {
      return pending.length;
    },
    get open() {
      return open;
    },
    stream(): void {
      let controller!: ReadableStreamDefaultController<Uint8Array>;
      const stream = new ReadableStream<Uint8Array>({
        start(c) {
          controller = c;
        },
      });
      open = {
        emit: (event) => controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`)),
        close: () => {
          open = undefined;
          try {
            controller.close();
          } catch {
            // The session cancelled it already.
          }
        },
        error: (reason) => {
          open = undefined;
          controller.error(reason);
        },
      };
      pending.shift()!.resolve({success: true, data: {stream}});
    },
    reject(result: {status?: number; unsent?: true}): void {
      pending.shift()!.resolve({success: false, error: 'Rejected', ...result});
    },
    forget(): void {
      open = undefined;
    },
  };
}

/** Lets every promise and stream the last step started run as far as it can. */
async function settle(): Promise<void> {
  for (let turn = 0; turn < 6; turn += 1) {
    await new Promise((resolve) => setImmediate(resolve));
  }
}

/* ------------------------------------------------------------------------------------------------
 * The model
 * --------------------------------------------------------------------------------------------- */

interface ModelTurn {
  status: 'streaming' | 'complete' | 'error';
  reason?: 'failed' | 'cancelled';
  error?: string;
}

interface Model {
  calls: number;
  /** The dev warnings so far: one per dispatch withheld while a request is in flight. */
  warnings: number;
  /** The phase of the request in flight, if any. */
  phase: 'pending' | 'streaming' | undefined;
  turns: ModelTurn[];
  sessionId: string | undefined;
  sessionToken: string | undefined;
  unconfirmedSessionId: string | undefined;
  mayHaveReserved: boolean;
}

const LIFECYCLE = ['RUN_STARTED', 'turn_started'] as const;
const TERMINAL = ['RUN_FINISHED', 'turn_complete'] as const;
const KEY_IDS = ['3b241101-e2bb-4255-8caf-4136c566a962', SESSION_ID] as const;

type Step =
  | {kind: 'prompt'}
  | {kind: 'retry'; last: boolean}
  | {kind: 'cancel'}
  | {kind: 'answer'}
  | {kind: 'reject'; status?: number; unsent?: true}
  | {
      kind: 'keys';
      type: (typeof LIFECYCLE)[number] | 'RUN_ERROR' | 'CUSTOM';
      sessionId?: string;
      sessionToken?: string;
    }
  | {kind: 'finish'; type: (typeof TERMINAL)[number]; sessionId?: string; sessionToken?: string}
  | {kind: 'fail'; how: 'RUN_ERROR' | 'error' | 'drop' | 'end'; sessionToken?: string}
  | {kind: 'snapshot'};

const keysArb = fc.record(
  {
    sessionId: fc.constantFrom(...KEY_IDS),
    sessionToken: fc.constantFrom('token-a', 'token-b'),
  },
  {requiredKeys: []}
);

const stepArb: fc.Arbitrary<Step> = fc.oneof(
  {arbitrary: fc.constant({kind: 'prompt'} as const), weight: 4},
  fc.record({kind: fc.constant('retry' as const), last: fc.boolean()}),
  fc.constant({kind: 'cancel'} as const),
  {arbitrary: fc.constant({kind: 'answer'} as const), weight: 3},
  fc.oneof(
    fc.constantFrom(400, 403, 500, 502, 504).map((status) => ({kind: 'reject' as const, status})),
    fc.constant({kind: 'reject' as const, unsent: true as const}),
    fc.constant({kind: 'reject' as const})
  ),
  {
    arbitrary: fc
      .tuple(fc.constantFrom(...LIFECYCLE, 'RUN_ERROR' as const, 'CUSTOM' as const), keysArb)
      .map(([type, keys]) => ({kind: 'keys' as const, type, ...keys})),
    weight: 2,
  },
  {
    arbitrary: fc
      .tuple(fc.constantFrom(...TERMINAL), keysArb)
      .map(([type, keys]) => ({kind: 'finish' as const, type, ...keys})),
    weight: 2,
  },
  fc.record(
    {
      kind: fc.constant('fail' as const),
      how: fc.constantFrom('RUN_ERROR' as const, 'error' as const, 'drop' as const, 'end' as const),
      sessionToken: fc.constant('token-c'),
    },
    {requiredKeys: ['kind', 'how']}
  ),
  fc.constant({kind: 'snapshot'} as const)
);

/** The keys an event carries, as the endpoint sends them. */
function keyFields(step: {sessionId?: string; sessionToken?: string}): Record<string, string> {
  return {
    ...(step.sessionId !== undefined && {conversationSessionId: step.sessionId}),
    ...(step.sessionToken !== undefined && {conversationToken: step.sessionToken}),
  };
}

function adoptKeys(model: Model, keys: {sessionId?: string; sessionToken?: string}): void {
  if (keys.sessionId === undefined && keys.sessionToken === undefined) {
    return;
  }
  const sessionId = keys.sessionId ?? model.sessionId;
  if (sessionId === model.sessionId) {
    model.sessionToken = keys.sessionToken ?? model.sessionToken;
    return;
  }
  if (keys.sessionToken === undefined) {
    model.unconfirmedSessionId = sessionId;
  }
  model.sessionId = sessionId;
  model.sessionToken = keys.sessionToken;
}

function endRequest(model: Model): void {
  model.phase = undefined;
  if (
    model.mayHaveReserved &&
    model.unconfirmedSessionId !== undefined &&
    model.sessionToken === undefined &&
    model.sessionId === model.unconfirmedSessionId
  ) {
    model.sessionId = undefined;
  }
}

function settleTurn(model: Model, turn: ModelTurn): void {
  model.turns[model.turns.length - 1] = turn;
  endRequest(model);
}

function startRequest(model: Model): void {
  model.calls += 1;
  model.phase = 'pending';
  model.mayHaveReserved = false;
}

/** Answers the pending request with a stream, if it is not streaming yet; false when idle. */
function answer(endpoint: ReturnType<typeof createEndpoint>, model: Model): boolean {
  if (model.phase === 'pending') {
    endpoint.stream();
    model.phase = 'streaming';
    model.mayHaveReserved = true;
  }
  return model.phase === 'streaming';
}

/** Runs `step` against the session and the model; returns whether it may change the snapshot. */
async function run(
  step: Step,
  session: Session,
  endpoint: ReturnType<typeof createEndpoint>,
  model: Model
): Promise<boolean> {
  const last = model.turns.at(-1);
  switch (step.kind) {
    case 'prompt': {
      void session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'hello'}});
      if (model.phase !== undefined) {
        model.warnings += 1;
        return false;
      }
      startRequest(model);
      model.turns.push({status: 'streaming'});
      return true;
    }
    case 'retry': {
      const turnId = step.last ? session.turns.at(-1)?.id : 'unknown-turn';
      session.retry(turnId ?? 'unknown-turn');
      if (!step.last || model.phase !== undefined || last?.status !== 'error') {
        return false;
      }
      startRequest(model);
      model.turns[model.turns.length - 1] = {status: 'streaming'};
      return true;
    }
    case 'cancel': {
      session.cancel();
      if (model.phase === undefined) {
        return false;
      }
      if (model.phase === 'pending') {
        model.mayHaveReserved = true;
      }
      endpoint.forget();
      settleTurn(model, {status: 'error', reason: 'cancelled', error: 'Cancelled'});
      // The run is settled at once, before the stream reader learns of the abort.
      expect(session.turns.at(-1)).toMatchObject({status: 'error', reason: 'cancelled'});
      return true;
    }
    case 'answer':
      return model.phase === 'pending' && answer(endpoint, model);
    case 'reject': {
      if (model.phase !== 'pending') {
        return false;
      }
      endpoint.reject(step);
      model.mayHaveReserved =
        step.status === undefined ? !step.unsent : [403, 502, 504].includes(step.status);
      settleTurn(model, {status: 'error', reason: 'failed', error: 'Rejected'});
      return true;
    }
    case 'keys': {
      if (!answer(endpoint, model)) {
        return false;
      }
      endpoint.open!.emit({type: step.type, ...keyFields(step)});
      if (step.type === 'RUN_ERROR') {
        endpoint.open!.close();
        settleTurn(model, {
          status: 'error',
          reason: 'failed',
          error: 'An error occurred during the turn.',
        });
        return true;
      }
      if (step.type !== 'CUSTOM') {
        adoptKeys(model, step);
      }
      return true;
    }
    case 'finish': {
      if (!answer(endpoint, model)) {
        return false;
      }
      endpoint.open!.emit({type: step.type, ...keyFields(step)});
      endpoint.open!.close();
      adoptKeys(model, step);
      settleTurn(model, {status: 'complete'});
      return true;
    }
    case 'fail': {
      if (!answer(endpoint, model)) {
        return false;
      }
      const stream = endpoint.open!;
      if (step.how === 'RUN_ERROR') {
        stream.emit({type: 'RUN_ERROR', message: 'Run failed', ...keyFields(step)});
        stream.close();
        settleTurn(model, {status: 'error', reason: 'failed', error: 'Run failed'});
      } else if (step.how === 'error') {
        stream.emit({type: 'error', error: {message: 'Gateway failed'}, ...keyFields(step)});
        stream.close();
        adoptKeys(model, step);
        settleTurn(model, {status: 'error', reason: 'failed', error: 'Gateway failed'});
      } else if (step.how === 'drop') {
        stream.error(new Error('Connection dropped'));
        settleTurn(model, {status: 'error', reason: 'failed', error: 'Connection dropped'});
      } else {
        stream.close();
        settleTurn(model, {
          status: 'error',
          reason: 'failed',
          error: 'Stream ended without a terminal event.',
        });
      }
      return true;
    }
    case 'snapshot':
      return false;
  }
}

function expectSnapshotOfSession(session: Session): void {
  const snapshot = session.getSnapshot();
  expect(session.getSnapshot()).toBe(snapshot);
  expect(snapshot.turns).toBe(session.turns);
  expect(snapshot.initialization).toBe(session.initialization);
  expect(snapshot.surfaces).toBe(session.surfaces);
  expect(snapshot.a2uiMessages).toBe(session.a2uiMessages);
  expect(snapshot.state).toBe(session.state);
  expect(snapshot.request).toBe(session.request);
  expect(snapshot.actionError).toBe(session.actionError);
  expect(snapshot.concurrentRequests).toBe(session.concurrentRequests);
  expect(snapshot.concurrentFailures).toBe(session.concurrentFailures);
  expect(Object.isFrozen(snapshot)).toBe(true);
}

describe('request lifecycle laws (ADR-010, ADR-018)', () => {
  beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    callMock.mockReset();
    vi.restoreAllMocks();
  });

  it('sends one request at a time, settles each run as its stream says, adopts the lifecycle keys and keeps the snapshot stable', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.constantFrom<{sessionId?: string; sessionToken?: string}>(
          {},
          {sessionId: SESSION_ID},
          {sessionId: SESSION_ID, sessionToken: 'token-0'}
        ),
        fc.array(stepArb, {minLength: 4, maxLength: 20}),
        async (keys, steps) => {
          callMock.mockReset();
          const endpoint = createEndpoint();
          const session = createSession(configFor(keys));
          const warn = vi.mocked(console.warn);
          warn.mockClear();
          const model: Model = {
            calls: 0,
            warnings: 0,
            phase: undefined,
            turns: [],
            sessionId: keys.sessionId,
            sessionToken: keys.sessionToken,
            unconfirmedSessionId: keys.sessionToken === undefined ? keys.sessionId : undefined,
            mayHaveReserved: false,
          };
          let notifications = 0;
          session.subscribe(() => notifications++);

          for (const step of steps) {
            const before = session.getSnapshot();
            const notified = notifications;
            const changes = await run(step, session, endpoint, model);
            await settle();

            if (!changes) {
              expect(session.getSnapshot()).toBe(before);
              expect(notifications).toBe(notified);
            }
            expect(callMock).toHaveBeenCalledTimes(model.calls);
            expect(session.request).toEqual(
              model.phase && {kind: 'prompt', turnId: session.turns.at(-1)!.id}
            );
            expect(warn).toHaveBeenCalledTimes(model.warnings);
            for (const [message] of warn.mock.calls) {
              expect(message).toBe(
                '[converse] dispatchAction: withheld: another request is in flight.'
              );
            }
            expect(
              session.turns.map(({status, reason, error}) => ({status, reason, error}))
            ).toEqual(model.turns.map(({status, reason, error}) => ({status, reason, error})));
            expect(session.sessionId).toBe(model.sessionId);
            expect(session.sessionToken).toBe(model.sessionToken);
            expectSnapshotOfSession(session);
          }
          session.cancel();
          await settle();
        }
      ),
      {numRuns: NUM_RUNS}
    );
  });
});

/* ------------------------------------------------------------------------------------------------
 * Component actions (ADR-018 as amended, ADR-019)
 * --------------------------------------------------------------------------------------------- */

const actionContracts = z.discriminatedUnion('component', [
  z.strictObject({component: z.literal('SessionShell')}),
  z.strictObject({
    component: z.literal('NextActionsBar'),
    actions: z
      .strictObject({
        selectAction: z.strictObject({payload: z.strictObject({actionId: z.string()})}),
      })
      .optional(),
  }),
]) as unknown as ContractsSchema;

function barSnapshot(announced: boolean): Record<string, unknown> {
  return {
    type: 'ACTIVITY_SNAPSHOT',
    messageId: 'bar',
    activityType: 'a2ui-surface',
    ...(announced && {metadata: {turnOpeningActions: {bar: ['selectAction']}}}),
    content: {
      messages: [
        {
          version: '1.0',
          createSurface: {
            surfaceId: 'bar',
            components: [{id: 'root', component: 'NextActionsBar'}],
          },
        },
      ],
    },
  };
}

type Outcome =
  | {kind: 'finish'; type: 'RUN_FINISHED' | 'turn_complete'}
  | {kind: 'RUN_ERROR'; message?: string; code?: unknown}
  | {kind: 'reject'}
  | {kind: 'drop'}
  | {kind: 'end'}
  | {kind: 'cancel'};

const outcomeArb: fc.Arbitrary<Outcome> = fc.oneof(
  fc.constantFrom('RUN_FINISHED' as const, 'turn_complete' as const).map((type) => ({
    kind: 'finish' as const,
    type,
  })),
  fc.record(
    {
      kind: fc.constant('RUN_ERROR' as const),
      message: fc.constantFrom('', 'Out of stock'),
      code: fc.constantFrom<unknown>('', 'AGENT:UPSTREAM_TIMEOUT', 42),
    },
    {requiredKeys: ['kind']}
  ),
  fc.constantFrom({kind: 'reject'} as const, {kind: 'drop'} as const, {kind: 'end'} as const),
  fc.constant({kind: 'cancel'} as const)
);

/** The error an outcome reports, and the code it carries, or `undefined` when it succeeds. */
function failureOf(
  outcome: Outcome,
  ownsTurn: boolean
): {error: string; reason: 'failed' | 'cancelled'; errorCode?: string} | undefined {
  switch (outcome.kind) {
    case 'finish':
      return undefined;
    case 'RUN_ERROR': {
      const fallback = ownsTurn
        ? 'An error occurred during the turn.'
        : 'An error occurred during the action.';
      const code = typeof outcome.code === 'string' && outcome.code ? outcome.code : undefined;
      return {error: outcome.message || fallback, reason: 'failed', ...(code && {errorCode: code})};
    }
    case 'reject':
      return {error: 'Rejected', reason: 'failed'};
    case 'drop':
      return {error: 'Connection dropped', reason: 'failed'};
    case 'end':
      return {error: 'Stream ended without a terminal event.', reason: 'failed'};
    case 'cancel':
      return {error: 'Cancelled', reason: 'cancelled'};
  }
}

describe('component action laws (ADR-018 as amended, ADR-019)', () => {
  beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    callMock.mockReset();
    vi.restoreAllMocks();
  });

  it('opens a turn only for an announced action, settles only that turn, and reports any other failure as the actionError until the next request', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.boolean(),
        fc.string({maxLength: 8}),
        outcomeArb,
        fc.boolean(),
        async (announced, actionId, outcome, withText) => {
          callMock.mockReset();
          vi.mocked(console.warn).mockClear();
          const endpoint = createEndpoint();
          const session = createSession({...configFor({}), contracts: actionContracts});

          void session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'jackets'}});
          await settle();
          endpoint.stream();
          endpoint.open!.emit(barSnapshot(announced));
          endpoint.open!.emit({type: 'RUN_FINISHED'});
          endpoint.open!.close();
          await settle();
          const [prompted] = session.turns;
          expectSnapshotOfSession(session);
          const source = {
            component: 'NextActionsBar',
            name: 'selectAction',
            surfaceId: 'bar',
            sourceComponentId: 'root',
          };

          void session.dispatchAction({...source, context: {actionId}});
          await settle();

          expect(callMock).toHaveBeenCalledTimes(2);
          expect(callMock.mock.calls[1][0]).toMatchObject({
            message: null,
            action: {
              surfaceId: 'bar',
              name: 'selectAction',
              sourceComponentId: 'root',
              context: {actionId},
            },
          });
          const opened = session.turns[1];
          expect(session.turns).toHaveLength(announced ? 2 : 1);
          if (announced) {
            expect(opened).toMatchObject({
              status: 'streaming',
              input: {action: {...source, context: {actionId}}},
            });
          }
          expect(session.request).toEqual({
            kind: 'action',
            ...source,
            turnId: announced ? opened.id : prompted.id,
          });

          if (outcome.kind === 'reject') {
            endpoint.reject({status: 500});
          } else if (outcome.kind === 'cancel') {
            endpoint.stream();
            session.cancel();
          } else {
            endpoint.stream();
            const stream = endpoint.open!;
            if (withText) {
              stream.emit({type: 'TEXT_MESSAGE_START', messageId: 'm', role: 'assistant'});
              stream.emit({type: 'TEXT_MESSAGE_CONTENT', messageId: 'm', delta: 'More jackets'});
            }
            if (outcome.kind === 'finish') {
              stream.emit({type: outcome.type});
              stream.close();
            } else if (outcome.kind === 'RUN_ERROR') {
              stream.emit({type: 'RUN_ERROR', message: outcome.message, code: outcome.code});
              stream.close();
            } else if (outcome.kind === 'drop') {
              stream.error(new Error('Connection dropped'));
            } else {
              stream.close();
            }
          }
          await settle();

          const failure = failureOf(outcome, announced);
          expect(session.request).toBeUndefined();
          if (announced) {
            // The action owns the turn it opened: its outcome is that turn's, as a prompt's is.
            expect(session.turns[0]).toEqual(prompted);
            expect(session.turns[1]).toMatchObject(
              failure ? {status: 'error', ...failure} : {status: 'complete'}
            );
            expect(session.turns[1].errorCode).toBe(failure?.errorCode);
            expect(session.actionError).toBeUndefined();
          } else {
            // Any other action leaves the turn as it was, text included, and reports its failure.
            expect(session.turns).toEqual([prompted]);
            const reported =
              failure && failure.reason === 'failed'
                ? {
                    message: failure.error,
                    ...(failure.errorCode && {errorCode: failure.errorCode}),
                    ...source,
                  }
                : undefined;
            expect(session.actionError).toEqual(reported);
          }
          expectSnapshotOfSession(session);

          if (announced && failure) {
            // A retry sends the same action again, into the same turn.
            session.retry(opened.id);
            await settle();
            expect(callMock).toHaveBeenCalledTimes(3);
            expect(callMock.mock.calls[2][0]).toMatchObject({
              action: {
                surfaceId: 'bar',
                name: 'selectAction',
                sourceComponentId: 'root',
                context: {actionId},
              },
            });
            expect(session.request).toEqual({kind: 'action', ...source, turnId: opened.id});
            expect(session.turns[1]).toMatchObject({id: opened.id, status: 'streaming'});
            endpoint.stream();
            endpoint.open!.emit({type: 'RUN_FINISHED'});
            endpoint.open!.close();
            await settle();
            expect(session.turns[1]).toMatchObject({id: opened.id, status: 'complete'});
          }

          // The next request clears it as it starts.
          void session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'more'}});
          await settle();
          expect(session.actionError).toBeUndefined();
          session.cancel();
          await settle();
          // Nothing here is refused, so the session warns of nothing.
          expect(console.warn).not.toHaveBeenCalled();
        }
      ),
      {numRuns: NUM_RUNS}
    );
  });
});
