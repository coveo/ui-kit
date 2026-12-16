import {getEventListeners} from 'node:events';
import {isDeepStrictEqual} from 'node:util';
import fc from 'fast-check';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {z} from 'zod/v4';
import type {UnifiedEndpointClient} from '@/src/internal/api/unified/unified-endpoint-client.js';
import type {RequestLocale} from '@/src/internal/api/unified/unified-endpoint-types.js';
import type {NavigatorContext} from '@/src/internal/context/index.js';
import {actionCacheKey, createActionCache} from './action-cache.js';
import {
  announcementReader,
  concurrentAction,
  latestAnnouncement,
  readActionNames,
} from './announced-actions.js';
import {createConcurrentActions} from './concurrent-actions.js';
import type {ContractsSchema} from './contracts.js';
import {EMPTY_RENDERER_STREAM, appendToRendererStream} from './renderer-stream.js';
import {callWithRetry} from './request-retry.js';
import {EMPTY_UNRECORDED_STATE} from './session-state.js';
import {createSessionStore} from './store.js';
import type {Activity, ConcurrentFailure, ConcurrentRequest, Turn} from './types.js';

/**
 * The executable specification of concurrent and cached actions (ADR-020), log-only actions
 * (ADR-021), the announcements they come from (ADR-019, ADR-020) and the retries of a request.
 *
 * The concurrent lanes are checked against a step model, as the Oracles experiment of 2026-12-11
 * did with `@tanstack/oracles`, here in plain fast-check. A history of dispatches, answers and
 * clock ticks runs against `createConcurrentActions` with an endpoint the history answers; after
 * each step the model predicts:
 *
 * 1. **Latest wins**: an answer shows only while its dispatch is its lane's latest; an earlier
 *    uncached request of the lane is aborted.
 * 2. **Reuse**: a cached action's completed answer is shown again, with no request, while younger
 *    than the announced lifetime, for the same lane, payload and locale.
 * 3. **Only completed answers are cached**: a failure, a refusal or an answer without a terminal
 *    event leaves the next dispatch to send.
 * 4. **Joined**: a cached dispatch whose request is in flight joins it instead of sending another.
 * 5. **The lists follow the latest dispatch**: `concurrentRequests` lists a lane while its latest
 *    dispatch awaits its answer, `concurrentFailures` holds its latest dispatch's failure, the
 *    latest to fail last, until the lane dispatches again.
 * 6. **No throw**: `issue` never rejects.
 */

const NUM_RUNS = 100;

/* ------------------------------------------------------------------------------------------------
 * The session the lanes run in: one surface `s` with two `Box` nodes, `a` and `b`
 * --------------------------------------------------------------------------------------------- */

const contracts = z.discriminatedUnion('component', [
  z.strictObject({component: z.literal('Box'), state: z.strictObject({v: z.number()}).optional()}),
  z.strictObject({component: z.literal('Shell')}),
]) as unknown as ContractsSchema;

const createSurface = {
  version: '1.0',
  createSurface: {
    surfaceId: 's',
    catalogId: 'c',
    components: [
      {id: 'root', component: 'Shell'},
      {id: 'a', component: 'Box'},
      {id: 'b', component: 'Box'},
    ],
  },
};
const surfaceActivity: Activity = {
  id: 'shell',
  kind: 'a2ui-surface',
  replace: true,
  payload: {messages: [createSurface]},
};

type NodeId = 'a' | 'b';
type ActionName = 'live' | 'cached';
type Outcome =
  | 'ok'
  | 'run-error'
  | 'refused'
  | 'no-terminal'
  | 'error-after-finish'
  | 'dropped'
  | 'error-null';
/** An event that is no surface snapshot the answer applies. */
type Junk = 'none' | 'other-kind' | 'other-event' | 'no-content' | 'not-array';

type Step =
  | {kind: 'dispatch'; node: NodeId; action: ActionName; q: number; ttlMs: number; broken: boolean}
  | {kind: 'snapshot'; pick: number}
  | {
      kind: 'end';
      pick: number;
      outcome: Outcome;
      terminal: 'RUN_FINISHED' | 'turn_complete';
      message: string;
      code: string | number | undefined;
      junk: Junk;
    }
  | {kind: 'tick'; ms: number}
  | {kind: 'currency'; currency: string};

const step: fc.Arbitrary<Step> = fc.oneof(
  {
    weight: 5,
    arbitrary: fc.record({
      kind: fc.constant('dispatch' as const),
      node: fc.constantFrom<NodeId>('a', 'b'),
      action: fc.constantFrom<ActionName>('live', 'cached'),
      q: fc.integer({min: 0, max: 2}),
      ttlMs: fc.constantFrom(5, 20, 60_000),
      /** The navigator context throws, as when the locale is missing. */
      broken: fc.constantFrom(false, false, false, false, false, true),
    }),
  },
  {
    weight: 3,
    arbitrary: fc.record({kind: fc.constant('snapshot' as const), pick: fc.nat({max: 7})}),
  },
  {
    weight: 4,
    arbitrary: fc.record({
      kind: fc.constant('end' as const),
      pick: fc.nat({max: 7}),
      outcome: fc.constantFrom<Outcome>(
        'ok',
        'ok',
        'ok',
        'run-error',
        'run-error',
        'refused',
        'no-terminal',
        'error-after-finish',
        'dropped',
        'error-null',
        'error-null'
      ),
      terminal: fc.constantFrom('RUN_FINISHED' as const, 'turn_complete' as const),
      message: fc.constantFrom('', 'boom'),
      code: fc.constantFrom(undefined, '', 'AGENT:X', 5),
      junk: fc.constantFrom<Junk>(
        'none',
        'none',
        'other-kind',
        'other-event',
        'no-content',
        'not-array'
      ),
    }),
  },
  {
    weight: 2,
    arbitrary: fc.record({
      kind: fc.constant('tick' as const),
      ms: fc.constantFrom(1, 4, 5, 19, 20, 60_000),
    }),
  },
  {
    weight: 1,
    arbitrary: fc.record({
      kind: fc.constant('currency' as const),
      currency: fc.constantFrom('USD', 'EUR'),
    }),
  }
);
const history = fc.array(step, {maxLength: 30});

/* ------------------------------------------------------------------------------------------------
 * The endpoint the history answers, event by event
 * --------------------------------------------------------------------------------------------- */

const CONFIGURATION = {organizationId: 'org', accessToken: 'token', endpoint: 'https://endpoint'};

interface Call {
  action: {surfaceId: string; sourceComponentId: string; name: string; context: unknown};
  configuration: unknown;
  signal?: AbortSignal;
  keepalive?: boolean;
  /** Answers with a stream, once; `send` then writes events into it. */
  open: () => void;
  refuse: () => void;
  send: (events: readonly Record<string, unknown>[]) => void;
  close: (error?: 'error' | 'null') => void;
}

function sse(events: readonly Record<string, unknown>[]): string {
  return events.map((event) => `data: ${JSON.stringify(event)}\n\n`).join('');
}

function createEndpoint() {
  const calls: Call[] = [];
  const client: UnifiedEndpointClient = {
    call: (request, configuration, options) =>
      new Promise((resolve) => {
        let controller: ReadableStreamDefaultController<Uint8Array> | undefined;
        let settled = false;
        const call: Call = {
          action: (request as unknown as {action: Call['action']}).action,
          configuration,
          signal: options?.signal,
          keepalive: options?.keepalive,
          open: () => {
            if (settled) {
              return;
            }
            settled = true;
            resolve({
              success: true,
              data: {
                stream: new ReadableStream<Uint8Array>({
                  start(streamController) {
                    controller = streamController;
                  },
                }),
              },
            });
          },
          refuse: () => {
            settled = true;
            resolve({success: false, error: 'refused'});
          },
          send: (events) => {
            call.open();
            controller?.enqueue(new TextEncoder().encode(sse(events)));
          },
          close: (error) => {
            call.open();
            if (error === 'error') {
              controller?.error(new Error('connection lost'));
            } else if (error === 'null') {
              controller?.error(null);
            } else {
              controller?.close();
            }
          },
        };
        // The real client answers an aborted fetch with a failure; a fetch body errors on it.
        options?.signal?.addEventListener('abort', () => {
          if (!settled) {
            settled = true;
            resolve({success: false, error: 'aborted'});
          }
        });
        calls.push(call);
      }),
  };
  return {client, calls};
}

/** Lets every promise and stream the last step started run as far as it can. */
async function settle(): Promise<void> {
  for (let turn = 0; turn < 4; turn += 1) {
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
}

/* ------------------------------------------------------------------------------------------------
 * The model
 * --------------------------------------------------------------------------------------------- */

interface ModelRequest {
  id: number;
  lane: string;
  node: NodeId;
  key: string;
  cached: boolean;
  aborted: boolean;
  open: boolean;
  streaming: boolean;
  /** The snapshots it streamed so far, and whether one came while its dispatch was not the latest. */
  snapshots: number;
  passedOver: boolean;
  /** The dispatches waiting on it: the one that sent it, then any that joined it. */
  dispatches: ConcurrentRequest[];
}

function laneOf(node: NodeId, action: ActionName): string {
  return `${node}/${action}`;
}

function dispatchOf(node: NodeId, action: ActionName): ConcurrentRequest {
  return {component: 'Box', name: action, surfaceId: 's', sourceComponentId: node};
}

class Model {
  latest = new Map<string, string | undefined>();
  uncached = new Map<string, ModelRequest>();
  misses = new Map<string, ModelRequest>();
  cache = new Map<string, {id: number; snapshots: number; storedAt: number}>();
  shown: Partial<Record<NodeId, number>> = {};
  /** The data-model writes the renderer stream received. */
  rendered = 0;
  warnings = 0;
  listed = new Map<string, ConcurrentRequest>();
  failures = new Map<string, ConcurrentFailure>();
  requests: ModelRequest[] = [];
  now = 0;
  currency = 'USD';

  show(node: NodeId, id: number, snapshots: number) {
    if (snapshots > 0) {
      this.shown[node] = id;
      this.rendered += snapshots;
    }
  }

  claim(lane: string, key: string | undefined) {
    this.latest.set(lane, key);
    const running = this.uncached.get(lane);
    if (running) {
      running.aborted = true;
      running.open = false;
      this.uncached.delete(lane);
      this.settleDispatches(running, undefined);
    }
  }

  fail(lane: string, failure: ConcurrentFailure) {
    this.warnings += 1;
    this.failures.delete(lane);
    this.failures.set(lane, failure);
  }

  dispatch({node, action, q, ttlMs, broken}: Extract<Step, {kind: 'dispatch'}>) {
    const lane = laneOf(node, action);
    const dispatch = dispatchOf(node, action);
    if (broken) {
      this.claim(lane, undefined);
      this.listed.delete(lane);
      this.fail(lane, {...dispatch, message: 'no locale'});
      return;
    }
    const key = JSON.stringify([lane, this.currency, q]);
    this.claim(lane, key);
    if (action === 'cached') {
      const entry = this.cache.get(key);
      this.cache.delete(key);
      if (entry && this.now - entry.storedAt < ttlMs) {
        this.cache.set(key, entry);
        this.show(node, entry.id, entry.snapshots);
        this.listed.delete(lane);
        this.failures.delete(lane);
        return;
      }
    }
    this.listed.set(lane, dispatch);
    this.failures.delete(lane);
    const inFlight = action === 'cached' ? this.misses.get(key) : undefined;
    if (inFlight) {
      inFlight.dispatches.push(dispatch);
      return;
    }
    const request: ModelRequest = {
      id: this.requests.length,
      lane,
      node,
      key,
      cached: action === 'cached',
      aborted: false,
      open: true,
      streaming: false,
      snapshots: 0,
      passedOver: false,
      dispatches: [dispatch],
    };
    this.requests.push(request);
    if (request.cached) {
      this.misses.set(key, request);
    } else {
      this.uncached.set(lane, request);
    }
  }

  /** Reports a failure through the dispatch its lane lists, then unlists each of its dispatches. */
  settleDispatches(
    request: ModelRequest,
    failure: Omit<ConcurrentFailure, keyof ConcurrentRequest> | undefined
  ) {
    for (const dispatch of request.dispatches) {
      if (
        failure &&
        this.latest.get(request.lane) === request.key &&
        this.listed.get(request.lane) === dispatch
      ) {
        this.fail(request.lane, {...dispatch, ...failure});
      }
    }
    for (const dispatch of request.dispatches) {
      if (this.listed.get(request.lane) === dispatch) {
        this.listed.delete(request.lane);
      }
    }
  }

  snapshot(request: ModelRequest) {
    request.streaming = true;
    request.snapshots += 1;
    if (this.latest.get(request.lane) === request.key) {
      this.show(request.node, request.id, 1);
    } else {
      request.passedOver = true;
    }
  }

  end(request: ModelRequest, {outcome, message, code}: Extract<Step, {kind: 'end'}>) {
    request.open = false;
    if (this.uncached.get(request.lane) === request) {
      this.uncached.delete(request.lane);
    }
    this.misses.delete(request.key);
    const refused = outcome === 'refused' && !request.streaming;
    const completed = outcome === 'ok' || outcome === 'error-after-finish';
    if (completed) {
      // The whole answer again, when the node may show something else since.
      if (
        (request.passedOver || request.dispatches.length > 1) &&
        this.latest.get(request.lane) === request.key
      ) {
        this.show(request.node, request.id, request.snapshots);
      }
      if (request.cached) {
        this.cache.delete(request.key);
        this.cache.set(request.key, {
          id: request.id,
          snapshots: request.snapshots,
          storedAt: this.now,
        });
      }
    }
    const failure = refused
      ? {message: 'refused'}
      : outcome === 'run-error'
        ? {
            message: message || 'An error occurred during the action.',
            ...(typeof code === 'string' && code ? {errorCode: code} : {}),
          }
        : outcome === 'no-terminal'
          ? {message: 'Stream ended without a terminal event.'}
          : outcome === 'dropped' || outcome === 'refused'
            ? {message: 'connection lost'}
            : outcome === 'error-null'
              ? {message: 'null'}
              : undefined;
    this.settleDispatches(request, failure);
  }
}

function snapshotEvent(request: ModelRequest): Record<string, unknown> {
  return {
    type: 'ACTIVITY_SNAPSHOT',
    messageId: `answer-${request.id}`,
    activityType: 'a2ui-surface',
    content: {
      messages: [
        {
          version: '1.0',
          updateDataModel: {surfaceId: 's', path: `/state/${request.node}`, value: {v: request.id}},
        },
      ],
    },
  };
}

/** Events that carry no surface snapshot: none of them is applied. */
function junkEvents(request: ModelRequest, junk: Junk): Record<string, unknown>[] {
  const real = snapshotEvent(request);
  switch (junk) {
    case 'other-kind':
      return [{...real, activityType: 'other'}];
    case 'other-event':
      return [{...real, type: 'CUSTOM', name: 'x', value: 1}];
    case 'no-content':
      return [{type: 'ACTIVITY_SNAPSHOT', messageId: 'x', activityType: 'a2ui-surface'}];
    case 'not-array':
      return [{...real, content: {messages: 'x'}}];
    default:
      return [];
  }
}

function endEvents(
  request: ModelRequest,
  {outcome, terminal, message, code, junk}: Extract<Step, {kind: 'end'}>
) {
  const events = junkEvents(request, junk);
  if (outcome === 'ok' || outcome === 'error-after-finish') {
    events.push(
      terminal === 'RUN_FINISHED'
        ? {type: 'RUN_FINISHED', threadId: 't', runId: 'r'}
        : {type: 'turn_complete'}
    );
  } else if (outcome === 'run-error') {
    events.push({type: 'RUN_ERROR', message, ...(code === undefined ? {} : {code})});
  }
  return events;
}

const sorted = <T>(list: readonly T[]) => [...list].map((entry) => JSON.stringify(entry)).sort();

function renderedWrites(rendererStream: {messages: readonly unknown[]} | undefined): number {
  return (rendererStream?.messages ?? []).filter(
    (message) => 'updateDataModel' in (message as object)
  ).length;
}

describe('concurrent action laws (ADR-020)', () => {
  beforeEach(() => {
    vi.useFakeTimers({toFake: ['Date']});
    vi.setSystemTime(0);
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('shows the latest answer, reuses completed cached ones, joins in-flight misses and lists what the latest dispatch awaits or failed', async () => {
    await fc.assert(
      fc.asyncProperty(history, async (steps) => {
        vi.setSystemTime(0);
        const warn = vi.mocked(console.warn);
        warn.mockClear();
        const {client, calls} = createEndpoint();
        const store = createSessionStore<Turn>({
          turns: [],
          initialization: {activities: [surfaceActivity], status: 'complete'},
          state: {},
          unrecordedState: EMPTY_UNRECORDED_STATE,
          rendererStream: appendToRendererStream(EMPTY_RENDERER_STREAM, [createSurface]),
        });
        // Every notification changes something a subscriber can read, or reports a failure again.
        let previous = store.getState();
        let emptyNotifications = 0;
        store.subscribe(() => {
          const next = store.getState();
          if (
            isDeepStrictEqual(next, previous) &&
            next.concurrentFailures === previous.concurrentFailures
          ) {
            emptyNotifications += 1;
          }
          previous = next;
        });
        const model = new Model();
        let brokenNext = false;
        const lanes = createConcurrentActions({
          store,
          client,
          config: {contracts, ...CONFIGURATION},
          readNavigatorContext: () => {
            if (brokenNext) {
              throw new Error('no locale');
            }
            const locale: RequestLocale = {language: 'en', country: 'US', currency: model.currency};
            return {navigatorContext: {} as NavigatorContext, locale};
          },
          buildActionRequest: (action) => ({action}) as never,
        });
        let rejected = 0;

        for (const current of steps) {
          const open = model.requests.filter((request) => request.open);
          if (current.kind === 'dispatch') {
            brokenNext = current.broken;
            lanes
              .issue(
                dispatchOf(current.node, current.action),
                {q: current.q},
                current.action === 'cached' ? {ttlMs: current.ttlMs} : undefined
              )
              .catch(() => (rejected += 1));
            model.dispatch(current);
          } else if (current.kind === 'snapshot') {
            if (open.length === 0) {
              continue;
            }
            const request = open[current.pick % open.length];
            calls[request.id].send([snapshotEvent(request)]);
            model.snapshot(request);
          } else if (current.kind === 'end') {
            if (open.length === 0) {
              continue;
            }
            const request = open[current.pick % open.length];
            const call = calls[request.id];
            if (current.outcome === 'refused' && !request.streaming) {
              call.refuse();
            } else {
              call.send(endEvents(request, current));
              // A stream that fails drops what it has not delivered: let the events arrive first.
              await settle();
              const fails =
                current.outcome === 'dropped' ||
                current.outcome === 'refused' ||
                current.outcome === 'error-after-finish';
              call.close(fails ? 'error' : current.outcome === 'error-null' ? 'null' : undefined);
            }
            model.end(request, current);
          } else if (current.kind === 'tick') {
            model.now += current.ms;
            vi.setSystemTime(model.now);
          } else {
            model.currency = current.currency;
          }
          await settle();

          const state = store.getState();
          const layer = state.unrecordedState?.get('s');
          for (const node of ['a', 'b'] as const) {
            const shown = model.shown[node];
            expect(layer?.get(`/state/${node}`)).toStrictEqual(
              shown === undefined ? undefined : {v: shown}
            );
          }
          expect(renderedWrites(state.rendererStream)).toBe(model.rendered);
          expect(calls).toHaveLength(model.requests.length);
          model.requests.forEach((request, index) => {
            expect(calls[index].signal?.aborted ?? false).toBe(request.aborted);
            expect(calls[index].configuration).toStrictEqual(CONFIGURATION);
            expect(calls[index].action).toMatchObject({
              surfaceId: 's',
              sourceComponentId: request.node,
            });
          });
          expect(sorted(state.concurrentRequests ?? [])).toStrictEqual(
            sorted([...model.listed.values()])
          );
          expect(state.concurrentFailures ?? []).toStrictEqual([...model.failures.values()]);
          expect(warn).toHaveBeenCalledTimes(model.warnings);
          expect(emptyNotifications).toBe(0);
        }
        expect(rejected).toBe(0);
      }),
      {numRuns: NUM_RUNS}
    );
  });

  it('reuses a cached answer that writes nothing without a store update or a request', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.constantFrom(5, 20, 60_000),
        fc.constantFrom(0, 4),
        fc.constantFrom<NodeId>('a', 'b'),
        async (ttlMs, wait, node) => {
          vi.setSystemTime(0);
          const {client, calls} = createEndpoint();
          const store = createSessionStore<Turn>({
            turns: [],
            initialization: {activities: [surfaceActivity], status: 'complete'},
            unrecordedState: EMPTY_UNRECORDED_STATE,
            rendererStream: appendToRendererStream(EMPTY_RENDERER_STREAM, [createSurface]),
          });
          const lanes = createConcurrentActions({
            store,
            client,
            config: {contracts, ...CONFIGURATION},
            readNavigatorContext: () => ({
              navigatorContext: {} as NavigatorContext,
              locale: {language: 'en', country: 'US', currency: 'USD'},
            }),
            buildActionRequest: (action) => ({action}) as never,
          });
          const dispatch = dispatchOf(node, 'cached');
          void lanes.issue(dispatch, {q: 1}, {ttlMs});
          calls[0].send([{type: 'RUN_FINISHED', threadId: 't', runId: 'r'}]);
          calls[0].close();
          await settle();
          const before = store.getState();
          const listener = vi.fn();
          store.subscribe(listener);
          vi.setSystemTime(wait);
          await lanes.issue(dispatch, {q: 1}, {ttlMs});
          expect(calls).toHaveLength(1);
          expect(listener).not.toHaveBeenCalled();
          expect(store.getState()).toBe(before);
        }
      ),
      {numRuns: 20}
    );
  });

  it('sends a log-only action with keepalive, never aborts it, and applies, lists and reports nothing', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(
          fc.record({
            node: fc.constantFrom<NodeId>('a', 'b'),
            page: fc.boolean(),
            outcome: fc.constantFrom<Outcome>(
              'ok',
              'run-error',
              'refused',
              'no-terminal',
              'error-after-finish',
              'dropped'
            ),
            terminal: fc.constantFrom('RUN_FINISHED' as const, 'turn_complete' as const),
            message: fc.constantFrom('', 'boom'),
            broken: fc.boolean(),
          }),
          {maxLength: 6}
        ),
        async (logs) => {
          const {client, calls} = createEndpoint();
          const store = createSessionStore<Turn>({
            turns: [],
            initialization: {activities: [surfaceActivity], status: 'complete'},
          });
          const before = store.getState();
          let broken = false;
          const lanes = createConcurrentActions({
            store,
            client,
            config: {contracts, ...CONFIGURATION},
            readNavigatorContext: () => {
              if (broken) {
                throw new Error('no locale');
              }
              return {
                navigatorContext: {} as NavigatorContext,
                locale: {language: 'en', country: 'US', currency: 'USD'},
              };
            },
            buildActionRequest: (action) => ({action}) as never,
          });
          const warn = vi.mocked(console.warn);
          warn.mockClear();
          const done: Promise<void>[] = [];
          const failures: string[] = [];
          for (const log of logs) {
            broken = log.broken;
            const sent = calls.length;
            done.push(
              log.page
                ? lanes.logPageAction('pageView', {n: 1})
                : lanes.log(dispatchOf(log.node, 'live'), {n: 1})
            );
            if (log.broken) {
              failures.push('no locale');
              expect(calls).toHaveLength(sent);
              continue;
            }
            // Reaches fetch before it returns.
            expect(calls).toHaveLength(sent + 1);
            const call = calls[sent];
            expect(call.keepalive).toBe(true);
            expect(call.signal).toBeUndefined();
            expect(call.configuration).toStrictEqual(CONFIGURATION);
            expect(call.action).toMatchObject(
              log.page
                ? {name: 'pageView', context: {n: 1}}
                : {surfaceId: 's', sourceComponentId: log.node, name: 'live', context: {n: 1}}
            );
            const request = {id: sent, node: log.node} as ModelRequest;
            if (log.outcome === 'refused') {
              call.refuse();
              failures.push('refused');
              continue;
            }
            call.send([
              snapshotEvent(request),
              ...endEvents(request, {
                kind: 'end',
                pick: 0,
                outcome: log.outcome,
                terminal: log.terminal,
                message: log.message,
                code: undefined,
                junk: 'none',
              }),
            ]);
            await settle();
            call.close(
              log.outcome === 'dropped' || log.outcome === 'error-after-finish'
                ? 'error'
                : undefined
            );
            if (log.outcome === 'run-error') {
              failures.push(log.message || 'An error occurred during the action.');
            } else if (log.outcome === 'no-terminal') {
              failures.push('Stream ended without a terminal event.');
            } else if (log.outcome === 'dropped') {
              failures.push('connection lost');
            }
          }
          await Promise.all(done);
          expect(store.getState()).toBe(before);
          // A failure is a development warning, and only that; they arrive in any order.
          expect(
            warn.mock.calls.map(([message]) => String(message).replace(/^.*failed: /, '')).sort()
          ).toStrictEqual(failures.sort());
        }
      ),
      {numRuns: NUM_RUNS}
    );
  });
});

/* ------------------------------------------------------------------------------------------------
 * The answer cache (action-cache TSDoc)
 * --------------------------------------------------------------------------------------------- */

describe('answer cache laws (action-cache TSDoc: bounded, least recently used first out)', () => {
  it('keeps the 100 most recently used answers, each while younger than the lifetime read', () => {
    // Enough distinct keys, set again and read again, to pass the bound of 100 in any order.
    const op = fc.oneof(
      {
        weight: 6,
        arbitrary: fc.record({kind: fc.constant('set' as const), key: fc.nat({max: 110})}),
      },
      {
        weight: 3,
        arbitrary: fc.record({
          kind: fc.constant('get' as const),
          key: fc.nat({max: 110}),
          ttlMs: fc.constantFrom(1, 10, 1000),
        }),
      },
      {
        weight: 1,
        arbitrary: fc.record({
          kind: fc.constant('tick' as const),
          ms: fc.constantFrom(1, 9, 10, 500),
        }),
      }
    );
    fc.assert(
      fc.property(fc.array(op, {minLength: 150, maxLength: 500}), (ops) => {
        let now = 0;
        const cache = createActionCache(() => now);
        const model = new Map<string, {messages: unknown[]; storedAt: number}>();
        for (const current of ops) {
          if (current.kind === 'tick') {
            now += current.ms;
          } else if (current.kind === 'set') {
            const messages = [current.key, now];
            cache.set(String(current.key), messages);
            model.delete(String(current.key));
            model.set(String(current.key), {messages, storedAt: now});
            if (model.size > 100) {
              model.delete(model.keys().next().value!);
            }
          } else {
            const entry = model.get(String(current.key));
            model.delete(String(current.key));
            const fresh = entry && now - entry.storedAt < current.ttlMs;
            if (fresh) {
              model.set(String(current.key), entry);
            }
            expect(cache.get(String(current.key), current.ttlMs)).toBe(
              fresh ? entry.messages : undefined
            );
          }
        }
      }),
      {numRuns: NUM_RUNS}
    );
  });

  it('keys an answer by lane, locale and payload, whatever the order of an object keys', () => {
    const payload = fc.jsonValue({maxDepth: 3});
    const shuffle = (value: unknown): unknown =>
      Array.isArray(value)
        ? value.map(shuffle)
        : typeof value === 'object' && value !== null
          ? Object.fromEntries(
              Object.entries(value)
                .reverse()
                .map(([key, item]) => [key, shuffle(item)])
            )
          : value;
    const origin = fc.record({
      surfaceId: fc.constantFrom('s', 't'),
      sourceComponentId: fc.constantFrom('a', 'b'),
      name: fc.constantFrom('x', 'y'),
    });
    const locale = fc.record({
      language: fc.constantFrom('en', 'fr'),
      country: fc.constantFrom('US', 'CA'),
      currency: fc.constantFrom('USD', 'CAD'),
    });
    fc.assert(
      fc.property(origin, origin, locale, locale, payload, payload, (o1, o2, l1, l2, p1, p2) => {
        const same = (a: unknown, b: unknown) =>
          JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));
        expect(actionCacheKey(o1, p1, l1) === actionCacheKey(o1, shuffle(p1), l1)).toBe(true);
        expect(actionCacheKey(o1, p1, l1) === actionCacheKey(o2, p2, l2)).toBe(
          same(o1, o2) && same(l1, l2) && same(p1, p2)
        );
        expect(actionCacheKey(o1, [0, 1], l1)).not.toBe(actionCacheKey(o1, {'0': 0, '1': 1}, l1));
        expect(actionCacheKey(o1, undefined, l1)).toBe(actionCacheKey(o1, null, l1));
      }),
      {numRuns: NUM_RUNS}
    );

    function canonical(value: unknown): unknown {
      if (Array.isArray(value)) {
        return value.map(canonical);
      }
      if (typeof value === 'object' && value !== null) {
        return Object.keys(value)
          .sort()
          .map((key) => [key, canonical((value as Record<string, unknown>)[key])]);
      }
      return value;
    }
  });
});

/* ------------------------------------------------------------------------------------------------
 * Announcements (ADR-019, ADR-020, ADR-021)
 * --------------------------------------------------------------------------------------------- */

describe('announcement laws (ADR-019, ADR-020, ADR-021: the latest well-formed announcement wins)', () => {
  /** An announced action, as ADR-020 and ADR-021 define its shape, written out independently. */
  function specAction(entry: unknown): {cache?: {ttlMs: number}; logOnly?: true} | undefined {
    if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) {
      return undefined;
    }
    const {cache, logOnly} = entry as {cache?: unknown; logOnly?: unknown};
    if (logOnly !== undefined && typeof logOnly !== 'boolean') {
      return undefined;
    }
    if (logOnly === true) {
      return {logOnly: true};
    }
    if (cache === undefined) {
      return {};
    }
    const ttlMs = (cache as {ttlMs?: unknown} | null)?.ttlMs;
    const wellFormed =
      typeof cache === 'object' &&
      cache !== null &&
      !Array.isArray(cache) &&
      typeof ttlMs === 'number' &&
      Number.isFinite(ttlMs) &&
      ttlMs > 0;
    return wellFormed ? {cache: cache as {ttlMs: number}} : undefined;
  }
  function specConcurrentEntry(entry: unknown): Record<string, unknown> | undefined {
    if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) {
      return undefined;
    }
    const actions = Object.entries(entry).map(
      ([name, action]) => [name, specAction(action)] as const
    );
    return actions.every(([, action]) => action !== undefined)
      ? Object.fromEntries(actions)
      : undefined;
  }
  function specNames(entry: unknown): readonly string[] | undefined {
    return Array.isArray(entry) && entry.every((name) => typeof name === 'string')
      ? entry
      : undefined;
  }

  const actionEntry = fc.oneof(
    fc.constant({}),
    fc.record({
      cache: fc.oneof(
        fc.record({ttlMs: fc.constantFrom(1000, 0, -5, Infinity, NaN, '10')}),
        fc.constantFrom(null, 5, [], 'x')
      ),
    }),
    fc.record(
      {
        logOnly: fc.constantFrom(true, false, 'yes', 1),
        cache: fc.constantFrom(undefined, null, {ttlMs: 1000}),
      },
      {requiredKeys: ['logOnly']}
    ),
    fc.constantFrom(null, 3, 'x', [])
  );
  const concurrentEntry = fc.oneof(
    fc.dictionary(fc.constantFrom('fetch', 'click'), actionEntry, {maxKeys: 2}),
    fc.constantFrom(null, [], 'x')
  );
  const namesEntry = fc.oneof(
    fc.array(fc.constantFrom('selectAction', 'go'), {maxLength: 2}),
    fc.constant(['go', 3]),
    fc.constantFrom(null, 'go', {})
  );
  const activities = (key: string, entry: fc.Arbitrary<unknown>) =>
    fc
      .array(
        fc.record(
          {
            metadata: fc.oneof(
              fc.record({
                [key]: fc.oneof(
                  fc.dictionary(fc.constantFrom('s', 't'), entry, {maxKeys: 2}),
                  fc.constantFrom(null, 'x')
                ),
              }),
              fc.constant(undefined)
            ),
          },
          {requiredKeys: []}
        ),
        {maxLength: 5}
      )
      .map((list) =>
        structuredClone(list).map((fields, index): Activity => ({
          id: `m${index}`,
          kind: 'a2ui-surface',
          replace: true,
          payload: {},
          ...fields,
        }))
      );

  it('reads an entry as the announced shape, or not at all', () => {
    fc.assert(
      fc.property(fc.oneof(namesEntry, concurrentEntry, actionEntry), (entry) => {
        expect(readActionNames(entry)).toStrictEqual(specNames(entry));
        expect(announcementReader('turnOpeningActions')!(entry)).toStrictEqual(specNames(entry));
        expect(announcementReader('concurrentActions')!(entry)).toStrictEqual(
          specConcurrentEntry(entry)
        );
        expect(announcementReader('concurrentActions')!({fetch: entry})).toStrictEqual(
          specConcurrentEntry({fetch: entry})
        );
      }),
      // Cheap, and some malformed entries are rare among the shapes.
      {numRuns: 1000}
    );
  });

  it('reads, for a surface, the latest entry that has the announced shape', () => {
    fc.assert(
      fc.property(
        activities('turnOpeningActions', namesEntry),
        activities('concurrentActions', concurrentEntry),
        fc.constantFrom('s', 't', 'u'),
        (opening, concurrent, surface) => {
          const latest = (list: Activity[], key: string, read: (entry: unknown) => unknown) => {
            let found: unknown;
            for (const activity of list) {
              const announcements = activity.metadata?.[key];
              if (
                typeof announcements === 'object' &&
                announcements !== null &&
                surface in announcements
              ) {
                found = read((announcements as Record<string, unknown>)[surface]) ?? found;
              }
            }
            return found;
          };
          expect(
            latestAnnouncement(opening, 'turnOpeningActions', surface, readActionNames)
          ).toStrictEqual(latest(opening, 'turnOpeningActions', specNames));
          expect(
            latestAnnouncement(
              concurrent,
              'concurrentActions',
              surface,
              announcementReader('concurrentActions')!
            )
          ).toStrictEqual(latest(concurrent, 'concurrentActions', specConcurrentEntry));
          const actions = latest(concurrent, 'concurrentActions', specConcurrentEntry) as
            | Record<string, unknown>
            | undefined;
          for (const name of ['fetch', 'click', 'toString']) {
            expect(concurrentAction(concurrent, surface, name)).toStrictEqual(
              actions && Object.hasOwn(actions, name) ? actions[name] : undefined
            );
          }
          expect(announcementReader('other')).toBeUndefined();
        }
      ),
      {numRuns: NUM_RUNS}
    );
  });
});

/* ------------------------------------------------------------------------------------------------
 * Retries (callWithRetry TSDoc)
 * --------------------------------------------------------------------------------------------- */

describe('retry laws (callWithRetry TSDoc)', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  type Attempt = {
    success: boolean;
    conflict?: {inFlightSequence?: number};
    status?: number;
    transient?: true;
  };
  const attempt: fc.Arbitrary<Attempt> = fc.oneof(
    fc.constant({success: true}),
    fc.constant({success: false, conflict: {}}),
    fc
      .constantFrom(429, 502, 503)
      .map((status) => ({success: false, status, transient: true as const})),
    fc.constant({success: false, status: 500}),
    fc.constant({success: false, transient: true as const})
  );

  it('retries conflicts within 30 s and transient failures 3 times within 5 s, waits as announced, and returns the last result', async () => {
    await fc.assert(
      // Jitters of 0.8 and 1 keep every wait a whole number of milliseconds, as the fake clock counts.
      fc.asyncProperty(
        fc.array(attempt, {minLength: 1, maxLength: 40}),
        fc.constantFrom('none', 'transient', 'transient without callback'),
        fc.constantFrom(0, 0.5),
        async (results, retrying, random) => {
          const transient = retrying !== 'none';
          vi.useFakeTimers();
          vi.setSystemTime(0);
          vi.spyOn(Math, 'random').mockReturnValue(random);
          const jitter = 0.8 + random * 0.4;
          const onRetry = vi.fn();
          let calls = 0;
          const run = callWithRetry(
            async () => results[Math.min(calls++, results.length - 1)],
            new AbortController().signal,
            retrying === 'transient' ? {transient: {onRetry}} : transient ? {transient: {}} : {}
          );
          let outcome: Attempt | undefined;
          void run.then((value) => (outcome = value));
          await vi.runAllTimersAsync();

          // The model: walk the results as the TSDoc says.
          let now = 0;
          let conflictRetries = 0;
          let transientAttempts = 1;
          let expectedCalls = 0;
          let retries = 0;
          let last: Attempt;
          for (;;) {
            last = results[Math.min(expectedCalls++, results.length - 1)];
            if (last.success) break;
            if (last.conflict) {
              const remaining = 30_000 - now;
              if (remaining <= 0) break;
              now += Math.min(Math.min(250 * 2 ** conflictRetries++ * jitter, 4_000), remaining);
              continue;
            }
            if (!transient || !last.transient || transientAttempts >= 3) break;
            const delay =
              (last.status === 429 ? 1_000 : 500) * 2 ** (transientAttempts - 1) * jitter;
            if (delay > 5_000 - now) break;
            transientAttempts++;
            retries++;
            now += delay;
          }
          expect(outcome).toBe(last);
          expect(calls).toBe(expectedCalls);
          expect(onRetry).toHaveBeenCalledTimes(retrying === 'transient' ? retries : 0);
          expect(Date.now()).toBeCloseTo(now, 6);
        }
      ),
      {numRuns: NUM_RUNS}
    );
  });

  it('rejects with an AbortError when the signal aborts before or during a wait, and stops waiting', async () => {
    await fc.assert(
      fc.asyncProperty(fc.boolean(), fc.integer({min: 0, max: 3}), async (before, waits) => {
        vi.useFakeTimers();
        const controller = new AbortController();
        if (before) {
          controller.abort();
        }
        let calls = 0;
        let outcome: unknown = 'pending';
        void callWithRetry(async () => {
          calls++;
          return {success: false, conflict: {}};
        }, controller.signal).then(
          () => (outcome = 'resolved'),
          (caught: unknown) => (outcome = caught)
        );
        // Let `waits` waits run out, then abort during the next one.
        for (let wait = 0; wait < waits && !before; wait += 1) {
          await vi.advanceTimersToNextTimerAsync();
        }
        await vi.advanceTimersByTimeAsync(1);
        controller.abort();
        await vi.advanceTimersByTimeAsync(0);
        expect(vi.getTimerCount()).toBe(0);
        expect((outcome as Error).name).toBe('AbortError');
        expect((outcome as Error).message).toBe('Aborted');
        expect(calls).toBe(before ? 1 : waits + 1);
        expect(getEventListeners(controller.signal, 'abort')).toHaveLength(0);
      }),
      {numRuns: NUM_RUNS}
    );
  });

  it('leaves no listener on the signal once its waits are over', async () => {
    await fc.assert(
      fc.asyncProperty(fc.integer({min: 0, max: 3}), async (conflicts) => {
        vi.useFakeTimers();
        const controller = new AbortController();
        let calls = 0;
        const run = callWithRetry(
          async () => (calls++ < conflicts ? {success: false, conflict: {}} : {success: true}),
          controller.signal
        );
        await vi.runAllTimersAsync();
        await run;
        expect(getEventListeners(controller.signal, 'abort')).toHaveLength(0);
      }),
      {numRuns: 20}
    );
  });
});
