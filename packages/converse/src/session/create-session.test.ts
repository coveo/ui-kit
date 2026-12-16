import {afterEach, beforeEach, describe, expect, it, type MockInstance, vi} from 'vitest';

/**
 * Unit tests for the session lifecycle.
 *
 * Covers the lifecycle guards and re-entry rules:
 *
 *   - cancel() during an in-flight stream stops consuming, retains the
 *     partial response already folded, and sets the active turn to `error`.
 *   - cancel() with nothing in flight is a no-op; turns unchanged.
 *   - a submitPrompt action opens a new turn, needs no active turn, and is
 *     ignored while a turn is streaming; turns unchanged.
 *   - while a turn is streaming, dispatchAction() is ignored; turns unchanged.
 *   - retry(turnId) on an `error` turn re-submits its input and sets the
 *     turn back to `streaming`.
 *   - retry with an unknown turnId, or a non-error turn, is a no-op.
 *
 * The session POSTs through `createUnifiedEndpointClient()` and folds the SSE
 * response into the active turn. To exercise the lifecycle without a real
 * network, the endpoint client is mocked with a fake whose `call` returns a
 * controllable {@link ControllableStream}: the test decides when the stream
 * emits activities and when it closes, so a turn can be held in `streaming`
 * indefinitely to probe the guards.
 */

const callMock = vi.fn<
  (
    request: unknown,
    configuration: unknown,
    options?: {signal?: AbortSignal}
  ) => Promise<
    | {success: true; data: {stream: ReadableStream<Uint8Array>}}
    | {
        success: false;
        error: string;
        conflict?: Record<string, never>;
        transient?: {retryAfterMs?: number};
      }
  >
>();

vi.mock('@/src/internal/api/unified/unified-endpoint-client.js', () => ({
  createUnifiedEndpointClient: () => ({call: callMock}),
}));

import {z} from 'zod/v4';
import type {ContractsSchema} from './contracts.js';
import type {NavigatorContext} from '@/src/internal/context/index.js';
import {createSession, type A2uiRendererAction, type SessionConfig} from './create-session.js';
import {
  type SerializedSession,
  SerializedSessionCatalogIdMismatchError,
  UnsupportedSerializedSessionVersionError,
} from './serialize.js';

/**
 * A locally-built A2-UI contract, INJECTED as test data exactly as a real
 * consumer would inject it. Built with this package's own Zod so the test is
 * independent of any concrete contract package. Mirrors the generated Coveo
 * shape: a discriminated union on `component` whose Pagination member carries
 * an optional strict `state` and `actions`.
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
  actions: z
    .strictObject({
      selectPage: z.strictObject({payload: z.strictObject({page: z.number().int().min(0)})}),
      setPageSize: z.strictObject({payload: z.strictObject({pageSize: z.number().int().min(1)})}),
    })
    .optional(),
});

const NextActionsBarSchema = z.strictObject({
  component: z.literal('NextActionsBar'),
  actions: z
    .strictObject({
      selectAction: z.strictObject({payload: z.strictObject({actionId: z.string()})}),
    })
    .optional(),
});

const ProductListSchema = z.strictObject({
  component: z.literal('ProductList'),
  actions: z
    .strictObject({
      productClick: z.strictObject({
        payload: z.strictObject({productId: z.string(), position: z.number().int().min(1)}),
      }),
    })
    .optional(),
});

const SessionShellSchema = z.strictObject({
  component: z.literal('SessionShell'),
  actions: z.strictObject({initialize: z.strictObject({payload: z.strictObject({})})}).optional(),
});

const contracts = z.discriminatedUnion('component', [
  SessionShellSchema,
  PaginationSchema,
  NextActionsBarSchema,
  ProductListSchema,
]) as unknown as ContractsSchema;

/**
 * A ReadableStream a test can feed SSE activities into and close on demand,
 * modelling an in-flight stream that stays open until the test decides.
 */
interface ControllableStream {
  stream: ReadableStream<Uint8Array>;
  /** Pushes a single SSE-framed activity into the stream. */
  emit(activity: Record<string, unknown>): void;
  /** Closes the stream, ending the turn's consumption. */
  close(): void;
  /** Errors the stream, as a dropped connection would. */
  error(reason: unknown): void;
  /** Resolves once the endpoint client's `call` has been invoked and the reader is attached. */
  readonly opened: Promise<void>;
}

const encoder = new TextEncoder();

function sseFrame(activity: Record<string, unknown>): Uint8Array {
  return encoder.encode(`data: ${JSON.stringify(activity)}\n\n`);
}

function createControllableStream(): ControllableStream {
  let controller!: ReadableStreamDefaultController<Uint8Array>;
  let markOpened!: () => void;
  const opened = new Promise<void>((resolve) => {
    markOpened = resolve;
  });

  const stream = new ReadableStream<Uint8Array>({
    start(c) {
      controller = c;
    },
    pull() {
      // The first pull happens once the session attaches its reader; use it to
      // signal that the stream is being consumed.
      markOpened();
    },
    cancel() {
      markOpened();
    },
  });

  return {
    stream,
    emit(activity) {
      controller.enqueue(sseFrame(activity));
    },
    close() {
      try {
        controller.close();
      } catch {
        // Already closed (e.g. after a cancel); ignore.
      }
    },
    error(reason) {
      controller.error(reason);
    },
    opened,
  };
}

/**
 * Queues a controllable stream as the result of the next `call`, returning the
 * handle so the test can drive it.
 */
function queueStream(): ControllableStream {
  const controllable = createControllableStream();
  callMock.mockImplementationOnce(async () => ({
    success: true,
    data: {stream: controllable.stream},
  }));
  return controllable;
}

const conflictError = 'Conflict: Another request is still being processed for this session.';

/** Queues a call that stays pending until aborted, then fails the way the client reports an abort. */
function queueAbortableCall(): void {
  callMock.mockImplementationOnce(
    (_request, _configuration, options) =>
      new Promise((resolve) => {
        options?.signal?.addEventListener('abort', () =>
          resolve({success: false, error: 'This operation was aborted'})
        );
      })
  );
}

/** Queues an `AGENT:ACTION_IN_FLIGHT` rejection as the result of the next `call`. */
function queueConflict(): void {
  callMock.mockImplementationOnce(async () => ({
    success: false,
    error: conflictError,
    conflict: {},
  }));
}

/** A completed surface carrying a Pagination node, so `selectPage` resolves a discriminant. */
const PAGINATION_SURFACE = {
  type: 'ACTIVITY_SNAPSHOT',
  messageId: 'surface-activity',
  activityType: 'a2ui-surface',
  content: {
    messages: [
      {
        version: '1.0',
        createSurface: {
          surfaceId: 'commerce-search-surface',
          components: [
            {id: 'root', component: 'CommerceSearch'},
            {id: 'pagination_1', component: 'Pagination'},
          ],
        },
      },
    ],
  },
};

const PAGE_ACTION = {
  component: 'Pagination',
  name: 'selectPage',
  surfaceId: 'commerce-search-surface',
  sourceComponentId: 'pagination_1',
};

function selectPageMessage(page: number) {
  return {
    name: 'selectPage',
    surfaceId: 'commerce-search-surface',
    sourceComponentId: 'pagination_1',
    context: {page},
  };
}

const navigatorContext: NavigatorContext = {
  clientId: 'client-1',
  location: null,
  referrer: null,
  userAgent: null,
  language: 'en',
  country: 'US',
  currency: 'USD',
};

const baseConfig: SessionConfig = {
  contracts,
  catalogId: 'catalog-1',
  organizationId: 'org-1',
  accessToken: 'token-1',
  agentConfigurationId: 'agent-configuration-1',
  trackingId: 'tracking-1',
  navigatorContextProvider: () => navigatorContext,
  initialize: false,
};

/** Waits for pending microtasks so folded state settles before assertions. */
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('createSession lifecycle', () => {
  beforeEach(() => {
    callMock.mockReset();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('request scope', () => {
    it.each([
      ['agentConfigurationId', undefined],
      ['agentConfigurationId', ''],
      ['agentConfigurationId', '  '],
      ['trackingId', undefined],
      ['trackingId', ''],
      ['trackingId', '  '],
      ['catalogId', undefined],
      ['catalogId', ''],
      ['catalogId', '  '],
    ])('throws when %s is %j', (key, value) => {
      expect(() => createSession({...baseConfig, [key]: value})).toThrow(key);
    });

    it('throws when the navigatorContextProvider is missing', () => {
      expect(() =>
        createSession({...baseConfig, navigatorContextProvider: undefined as never})
      ).toThrow('navigatorContextProvider');
    });

    it('sends the catalog ID, trimmed, as the renderer capabilities with the request', async () => {
      const catalogId = 'https://schema.converse.coveo.com/a2-ui/v1.3/catalog.json';
      const session = createSession({...baseConfig, catalogId: ` ${catalogId}\n`});

      const stream = queueStream();
      const turn = session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'find shoes'}});
      await stream.opened;

      expect(callMock.mock.calls[0][0]).toMatchObject({
        a2uiRendererCapabilities: {'1.0': {supportedCatalogIds: [catalogId]}},
      });

      stream.emit({type: 'RUN_FINISHED'});
      stream.close();
      await turn;
    });

    it('sends the agent configuration and tracking id, and the navigator locale, with the request', async () => {
      const session = createSession(baseConfig);

      const stream = queueStream();
      const turn = session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'find shoes'}});
      await stream.opened;

      expect(Object.keys(callMock.mock.calls[0][0] as object).slice(0, 5)).toEqual([
        'agentConfigurationId',
        'trackingId',
        'language',
        'country',
        'currency',
      ]);
      expect(callMock.mock.calls[0][0]).toMatchObject({
        agentConfigurationId: 'agent-configuration-1',
        trackingId: 'tracking-1',
        language: 'en',
        country: 'US',
        currency: 'USD',
      });

      stream.emit({type: 'RUN_FINISHED'});
      stream.close();
      await turn;
    });

    it('reads the locale from the navigator context on every request', async () => {
      let locale = {language: 'en', country: 'US', currency: 'USD'};
      const session = createSession({
        ...baseConfig,
        navigatorContextProvider: () => ({...navigatorContext, ...locale}),
      });

      for (const prompt of ['find shoes', 'find boots']) {
        const stream = queueStream();
        const turn = session.dispatchAction({name: 'submitPrompt', payload: {prompt}});
        await stream.opened;
        stream.emit({type: 'RUN_FINISHED'});
        stream.close();
        await turn;
        locale = {language: 'fr', country: 'CA', currency: 'CAD'};
      }

      expect(callMock.mock.calls[0][0]).toMatchObject({
        language: 'en',
        country: 'US',
        currency: 'USD',
      });
      expect(callMock.mock.calls[1][0]).toMatchObject({
        language: 'fr',
        country: 'CA',
        currency: 'CAD',
      });
    });

    it.each([
      ['language', undefined],
      ['language', '  '],
      ['country', ''],
      ['country', 840],
      ['currency', undefined],
    ])('fails the run, without a request, when the navigator %s is %j', async (key, value) => {
      const session = createSession({
        ...baseConfig,
        navigatorContextProvider: () => ({...navigatorContext, [key]: value}),
      });

      await session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'find shoes'}});

      expect(callMock).not.toHaveBeenCalled();
      expect(session.turns.at(-1)?.error).toContain(key);
    });
  });

  describe('consent (capture)', () => {
    const shopper = {
      ...navigatorContext,
      location: 'https://store.example.com/search?q=boots',
      referrer: 'https://store.example.com/',
      userAgent: 'Mozilla/5.0',
    };

    async function sentWith(...contexts: NavigatorContext[]): Promise<Record<string, unknown>[]> {
      let current = 0;
      const session = createSession({
        ...baseConfig,
        navigatorContextProvider: () => contexts[current],
      });
      for (; current < contexts.length; current++) {
        const stream = queueStream();
        const turn = session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'boots'}});
        await stream.opened;
        stream.emit({type: 'RUN_FINISHED'});
        stream.close();
        await turn;
      }
      return callMock.mock.calls.map((call) => call[0] as Record<string, unknown>);
    }

    const withConsent = {
      clientId: 'client-1',
      context: {
        capture: true,
        view: {url: shopper.location, referrer: shopper.referrer},
        user: {userAgent: shopper.userAgent},
      },
    };

    function expectNoShopperIdentifiers(request: Record<string, unknown>): void {
      expect(request).not.toHaveProperty('clientId');
      expect(request['context']).toMatchObject({
        capture: false,
        view: {url: shopper.location, referrer: null},
        user: {userAgent: null},
      });
    }

    it('sends capture: true with the shopper identifiers when the app provides none and has a client id', async () => {
      const [request] = await sentWith(shopper);

      expect(request).toMatchObject(withConsent);
    });

    it.each(['', '  '])(
      'sends capture: false, without the shopper identifiers, when the app provides none and the client id is %j',
      async (clientId) => {
        const [request] = await sentWith({...shopper, clientId});

        expectNoShopperIdentifiers(request);
      }
    );

    it("sends the app's capture: false without the shopper identifiers, but keeps the page URL", async () => {
      const [request] = await sentWith({...shopper, capture: false});

      expectNoShopperIdentifiers(request);
    });

    it("sends the app's capture: true", async () => {
      const [request] = await sentWith({...shopper, capture: true});

      expect(request).toMatchObject(withConsent);
    });

    it.each(['', '  '])(
      "sends capture: false, without the shopper identifiers, despite the app's capture: true when the client id is %j",
      async (clientId) => {
        const [request] = await sentWith({...shopper, clientId, capture: true});

        expectNoShopperIdentifiers(request);
      }
    );

    it('reads it on every request, so a withdrawn or given consent applies from the next one', async () => {
      const requests = await sentWith(
        shopper,
        {...shopper, capture: false},
        {...shopper, capture: true}
      );

      expect(requests[0]).toMatchObject(withConsent);
      expectNoShopperIdentifiers(requests[1]);
      expect(requests[2]).toMatchObject(withConsent);
    });

    it('sends it with an action, under the commerce-context encoding too', async () => {
      const session = createSession({
        ...baseConfig,
        navigatorContextProvider: () => ({...shopper, capture: false}),
        commerceContextProvider: () => ({cart: []}),
        initialize: true,
      });
      const stream = queueStream();
      await stream.opened;

      expect(callMock.mock.calls[0][0]).toMatchObject({action: {name: 'initialize'}});
      expectNoShopperIdentifiers(callMock.mock.calls[0][0] as Record<string, unknown>);
      stream.emit({type: 'RUN_FINISHED'});
      stream.close();
      await vi.waitFor(() => expect(session.initialization?.status).toBe('complete'));
    });
  });

  it('sends the navigator locale trimmed', async () => {
    const session = createSession({
      ...baseConfig,
      navigatorContextProvider: () => ({
        ...navigatorContext,
        language: ' en ',
        country: 'US\n',
        currency: '\tUSD',
      }),
    });

    await session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'find shoes'}});

    expect(callMock.mock.calls[0][0]).toMatchObject({
      language: 'en',
      country: 'US',
      currency: 'USD',
    });
  });

  it('fails the initialization, without a request, when the navigator locale is blank', async () => {
    const session = createSession({
      ...baseConfig,
      initialize: true,
      navigatorContextProvider: () => ({...navigatorContext, currency: ' '}),
    });
    await flush();

    expect(callMock).not.toHaveBeenCalled();
    expect(session.initialization).toMatchObject({status: 'error'});
    expect(session.initialization?.error).toContain('currency');
  });

  describe('submitPrompt action', () => {
    it('opens the first turn with no active turn and sends the prompt as a message', async () => {
      const session = createSession(baseConfig);

      const first = queueStream();
      const firstTurn = session.dispatchAction({
        name: 'submitPrompt',
        payload: {prompt: 'find shoes'},
      });
      await first.opened;

      expect(session.turns).toHaveLength(1);
      expect(session.turns[0].status).toBe('streaming');
      expect(session.turns[0].input.prompt).toBe('find shoes');
      expect(callMock.mock.calls[0][0]).toMatchObject({message: 'find shoes', action: null});

      first.emit({type: 'RUN_FINISHED'});
      first.close();
      await firstTurn;
      expect(session.turns[0].status).toBe('complete');
    });

    it('opens a follow-up turn that carries the Gateway session keys', async () => {
      const session = createSession(baseConfig);

      const first = queueStream();
      const firstTurn = session.dispatchAction({
        name: 'submitPrompt',
        payload: {prompt: 'find shoes'},
      });
      await first.opened;
      first.emit({
        type: 'RUN_STARTED',
        threadId: 'gateway-session-123',
        runId: 'gateway-run-123',
        conversationSessionId: 'gateway-session-123',
        conversationToken: 'gateway-token-abc',
      });
      first.emit({type: 'RUN_FINISHED'});
      first.close();
      await firstTurn;

      const followUp = queueStream();
      const followUpTurn = session.dispatchAction({
        name: 'submitPrompt',
        payload: {prompt: 'in red'},
      });
      await followUp.opened;
      followUp.emit({type: 'RUN_FINISHED'});
      followUp.close();
      await followUpTurn;

      expect(callMock).toHaveBeenCalledTimes(2);
      expect(callMock.mock.calls[1][0]).toMatchObject({
        message: 'in red',
        action: null,
        conversationSessionId: 'gateway-session-123',
        conversationToken: 'gateway-token-abc',
      });
      expect(session.turns.map((turn) => [turn.input.prompt, turn.status])).toEqual([
        ['find shoes', 'complete'],
        ['in red', 'complete'],
      ]);
    });
  });

  describe('a dispatch made while a request is in flight', () => {
    async function streamingPrompt(session: ReturnType<typeof createSession>) {
      const stream = queueStream();
      const turn = session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'first'}});
      await stream.opened;
      stream.emit(PAGINATION_SURFACE);
      await flush();
      return {stream, turn};
    }

    it('withholds a prompt, sending nothing and settling at once', async () => {
      const session = createSession(baseConfig);
      const {stream, turn} = await streamingPrompt(session);

      await session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'second'}});

      expect(callMock).toHaveBeenCalledTimes(1);
      expect(session.turns.map((candidate) => candidate.input.prompt)).toEqual(['first']);
      stream.emit({type: 'RUN_FINISHED'});
      stream.close();
      await turn;
    });

    it('withholds an action, sending nothing and settling at once', async () => {
      const session = createSession(baseConfig);
      const {stream, turn} = await streamingPrompt(session);

      await session.dispatchAction(selectPageMessage(2));

      expect(callMock).toHaveBeenCalledTimes(1);
      expect(session.request).toMatchObject({kind: 'prompt'});
      stream.emit({type: 'RUN_FINISHED'});
      stream.close();
      await turn;
    });
  });

  describe('Gateway session continuity', () => {
    it('reuses RUN_STARTED session metadata for the next action request', async () => {
      const session = createSession(baseConfig);

      const first = queueStream();
      const firstTurn = session.dispatchAction({
        name: 'submitPrompt',
        payload: {prompt: 'find shoes'},
      });
      await first.opened;
      first.emit({
        type: 'RUN_STARTED',
        threadId: 'gateway-session-123',
        runId: 'gateway-run-123',
        conversationSessionId: 'gateway-session-123',
        conversationToken: 'gateway-token-abc',
      });
      first.emit({
        type: 'ACTIVITY_SNAPSHOT',
        messageId: 'surface-activity',
        activityType: 'a2ui-surface',
        content: {
          messages: [
            {
              version: '1.0',
              createSurface: {
                surfaceId: 'commerce-search-surface',
                components: [
                  {id: 'root', component: 'CommerceSearch'},
                  {id: 'pagination_1', component: 'Pagination'},
                ],
              },
            },
          ],
        },
      });
      first.emit({type: 'RUN_FINISHED', threadId: 'gateway-session-123', runId: 'gateway-run-123'});
      first.close();
      await firstTurn;

      const actionStream = queueStream();
      const actionTurn = session.dispatchAction({
        name: 'selectPage',
        surfaceId: 'commerce-search-surface',
        sourceComponentId: 'pagination_1',
        context: {page: 2},
      });
      await flush();
      await actionStream.opened;

      expect(callMock).toHaveBeenCalledTimes(2);
      expect(callMock.mock.calls[1][0]).toMatchObject({
        conversationSessionId: 'gateway-session-123',
        conversationToken: 'gateway-token-abc',
      });

      actionStream.emit({type: 'RUN_FINISHED'});
      actionStream.close();
      await actionTurn;
    });
  });

  describe('dispatchAction preserves the originating surfaceId', () => {
    /**
     * An action must POST to ITS OWN originating surface
     * (the action's `surfaceId`), not to whichever surface happens to be
     * CommerceSearch. Actions from conversation-only surfaces must reach their
     * own surface rather than being dropped or misrouted.
     */
    async function seedCompletedTurn(
      session: ReturnType<typeof createSession>,
      createSurface: Record<string, unknown>
    ) {
      const first = queueStream();
      const firstTurn = session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'go'}});
      await first.opened;
      first.emit({
        type: 'ACTIVITY_SNAPSHOT',
        messageId: 'surface-activity',
        activityType: 'a2ui-surface',
        content: {messages: [{version: '1.0', createSurface}]},
      });
      first.emit({type: 'RUN_FINISHED'});
      first.close();
      await firstTurn;
    }

    it('routes an action from a conversation-only surface to that surface (was dropped)', async () => {
      const session = createSession(baseConfig);
      await seedCompletedTurn(session, {
        surfaceId: 'next-actions-surface',
        components: [
          {id: 'root', component: 'NextActionsBar'},
          {id: 'next_1', component: 'NextActionsBar'},
        ],
      });

      const actionStream = queueStream();
      const actionTurn = session.dispatchAction({
        name: 'selectAction',
        surfaceId: 'next-actions-surface',
        sourceComponentId: 'next_1',
        context: {actionId: 'a-42'},
      });
      await flush();
      await actionStream.opened;

      // The action reaches the endpoint even when no CommerceSearch surface
      // exists on the active turn.
      expect(callMock).toHaveBeenCalledTimes(2);
      expect(callMock.mock.calls[1][0]).toMatchObject({
        action: {surfaceId: 'next-actions-surface', name: 'selectAction'},
      });

      actionStream.emit({type: 'RUN_FINISHED'});
      actionStream.close();
      await actionTurn;
    });

    it('routes a conversation-only action to its own surface, not the commerce one', async () => {
      const session = createSession(baseConfig);
      // A turn with BOTH a CommerceSearch surface and a conversation-only one.
      const first = queueStream();
      const firstTurn = session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'go'}});
      await first.opened;
      first.emit({
        type: 'ACTIVITY_SNAPSHOT',
        messageId: 'surface-commerce',
        activityType: 'a2ui-surface',
        content: {
          messages: [
            {
              version: '1.0',
              createSurface: {
                surfaceId: 'commerce-search-surface',
                components: [
                  {id: 'root', component: 'CommerceSearch'},
                  {id: 'pagination_1', component: 'Pagination'},
                ],
              },
            },
          ],
        },
      });
      first.emit({
        type: 'ACTIVITY_SNAPSHOT',
        messageId: 'surface-next',
        activityType: 'a2ui-surface',
        content: {
          messages: [
            {
              version: '1.0',
              createSurface: {
                surfaceId: 'next-actions-surface',
                components: [{id: 'root', component: 'NextActionsBar'}],
              },
            },
          ],
        },
      });
      first.emit({type: 'RUN_FINISHED'});
      first.close();
      await firstTurn;

      const actionStream = queueStream();
      const actionTurn = session.dispatchAction({
        name: 'selectAction',
        surfaceId: 'next-actions-surface',
        sourceComponentId: 'root',
        context: {actionId: 'a-7'},
      });
      await flush();
      await actionStream.opened;

      // Routed to its OWN surface, not the CommerceSearch one.
      expect(callMock.mock.calls[1][0]).toMatchObject({
        action: {surfaceId: 'next-actions-surface'},
      });

      actionStream.emit({type: 'RUN_FINISHED'});
      actionStream.close();
      await actionTurn;
    });

    it('drops an action whose (surfaceId, node) is absent from the active turn', async () => {
      const session = createSession(baseConfig);
      await seedCompletedTurn(session, {
        surfaceId: 'commerce-search-surface',
        components: [
          {id: 'root', component: 'CommerceSearch'},
          {id: 'pagination_1', component: 'Pagination'},
        ],
      });

      // A surfaceId that does not exist on the active turn: recoverDiscriminant
      // finds no registry entry → nothing sent (drop upstream of executeAction).
      const dispatched = session.dispatchAction({
        name: 'selectPage',
        surfaceId: 'ghost-surface',
        sourceComponentId: 'pagination_1',
        context: {page: 2},
      });
      await flush();
      await dispatched;

      // Only the initial prompt reached the endpoint; the action was dropped.
      expect(callMock).toHaveBeenCalledTimes(1);
    });

    it.each(['userAction', 'action'])(
      'sends nothing for an action wrapped in %s, and says to unwrap it',
      async (wrapper) => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const session = createSession(baseConfig);

        await session.dispatchAction({
          [wrapper]: selectPageMessage(2),
        } as unknown as Parameters<typeof session.dispatchAction>[0]);

        expect(callMock).not.toHaveBeenCalled();
        expect(warn).toHaveBeenCalledWith(expect.stringContaining('the action is wrapped'));
      }
    );
  });

  describe('session-scoped surfaces (ADR-018)', () => {
    const surfaceSnapshot = (messageId: string, messages: unknown[]) => ({
      type: 'ACTIVITY_SNAPSHOT',
      messageId,
      activityType: 'a2ui-surface',
      content: {messages},
    });
    const searchSurface = surfaceSnapshot('search', [
      {
        version: '1.0',
        createSurface: {
          surfaceId: 'commerce-search-surface',
          catalogId: 'catalog',
          components: [
            {id: 'root', component: 'CommerceSearch'},
            {id: 'pagination_1', component: 'Pagination'},
          ],
        },
      },
    ]);
    const answerSurface = surfaceSnapshot('answer', [
      {
        version: '1.0',
        createSurface: {
          surfaceId: 'answer-surface',
          catalogId: 'catalog',
          components: [{id: 'root', component: 'NextActionsBar'}],
        },
      },
    ]);
    const pagination = {page: 1, pageSize: 24, totalEntries: 100, totalPages: 5};

    async function prompt(session: ReturnType<typeof createSession>, ...events: object[]) {
      const stream = queueStream();
      const turn = session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'go'}});
      await stream.opened;
      for (const event of events) {
        stream.emit(event as Record<string, unknown>);
      }
      stream.emit({type: 'RUN_FINISHED'});
      stream.close();
      await turn;
    }

    it('lists every live surface, and narrows each turn to the ones it created', async () => {
      const session = createSession(baseConfig);
      await prompt(session, searchSurface);
      await prompt(session, answerSurface);

      expect(session.surfaces.map((surface) => surface.surfaceId)).toEqual([
        'commerce-search-surface',
        'answer-surface',
      ]);
      expect(
        session.turns.map((turn) => turn.response.surfaces.map((surface) => surface.surfaceId))
      ).toEqual([['commerce-search-surface'], ['answer-surface']]);
    });

    it('sends an action from a surface an earlier turn created', async () => {
      const session = createSession(baseConfig);
      await prompt(session, searchSurface);
      await prompt(session, answerSurface);

      const stream = queueStream();
      const action = session.dispatchAction(selectPageMessage(2));
      await stream.opened;

      expect(callMock.mock.calls[2][0]).toMatchObject({
        action: {surfaceId: 'commerce-search-surface', name: 'selectPage'},
      });
      stream.emit({type: 'RUN_FINISHED'});
      stream.close();
      await action;
    });

    it('keeps a surface an action re-creates on the turn that drew it', async () => {
      const session = createSession(baseConfig);
      await prompt(session, searchSurface);
      await prompt(session, answerSurface);

      const stream = queueStream();
      const action = session.dispatchAction(selectPageMessage(2));
      await stream.opened;
      stream.emit({...searchSurface, messageId: 'restored-search'});
      stream.emit({type: 'RUN_FINISHED'});
      stream.close();
      await action;

      expect(
        session.turns.map((turn) => turn.response.surfaces.map((surface) => surface.surfaceId))
      ).toEqual([['commerce-search-surface'], ['answer-surface']]);
    });

    it('replaces a placeholder when a later turn creates it again without a catalog', async () => {
      const session = createSession(baseConfig);
      await prompt(
        session,
        surfaceSnapshot('placeholder', [
          {
            version: '1.0',
            createSurface: {
              surfaceId: 'carousel-placeholder',
              catalogId: 'catalog',
              components: [{id: 'root', component: 'ProductCarousel'}],
              dataModel: {isLoading: true},
            },
          },
        ])
      );

      const stream = queueStream();
      const turn = session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'go'}});
      await stream.opened;
      stream.emit(
        surfaceSnapshot('no-catalog', [
          {
            version: '1.0',
            createSurface: {
              surfaceId: 'carousel-placeholder',
              components: [{id: 'root', component: 'ProductCarousel'}],
            },
          },
        ])
      );
      await flush();
      const during = session.surfaces.map((surface) => surface.surfaceId);
      stream.emit({type: 'RUN_FINISHED'});
      stream.close();
      await turn;

      expect(during).toEqual(['carousel-placeholder']);
      expect(session.surfaces).toEqual([
        {surfaceId: 'carousel-placeholder', rootComponentType: 'ProductCarousel', isLoading: false},
      ]);
    });

    it('applies a later turn validated write to the state of an earlier surface', async () => {
      const session = createSession(baseConfig);
      await prompt(session, searchSurface);
      await prompt(
        session,
        surfaceSnapshot('update', [
          {
            version: '1.0',
            updateDataModel: {
              surfaceId: 'commerce-search-surface',
              path: '/state/pagination_1',
              value: pagination,
            },
          },
        ])
      );

      expect(session.state).toEqual({
        'commerce-search-surface': {state: {pagination_1: pagination}},
      });
    });

    const paginationWrite = surfaceSnapshot('write', [
      {
        version: '1.0',
        updateDataModel: {
          surfaceId: 'commerce-search-surface',
          path: '/state/pagination_1',
          value: pagination,
        },
      },
    ]);

    it('keeps a placeholder its turn left behind out while an action streams into that turn', async () => {
      const session = createSession(baseConfig);
      await prompt(
        session,
        searchSurface,
        surfaceSnapshot('placeholder', [
          {
            version: '1.0',
            createSurface: {
              surfaceId: 'carousel-placeholder',
              catalogId: 'catalog',
              components: [{id: 'root', component: 'ProductCarousel'}],
              dataModel: {isLoading: true},
            },
          },
        ])
      );

      const stream = queueStream();
      const action = session.dispatchAction(selectPageMessage(2));
      await stream.opened;
      const during = session.surfaces.map((surface) => surface.surfaceId);
      stream.emit({type: 'RUN_FINISHED'});
      stream.close();
      await action;

      expect(during).toEqual(['commerce-search-surface']);
      expect(session.surfaces.map((surface) => surface.surfaceId)).toEqual([
        'commerce-search-surface',
      ]);
    });

    it('starts a surface re-created under a live id with an empty state', async () => {
      const session = createSession(baseConfig);
      await prompt(session, searchSurface, paginationWrite);
      await prompt(session, surfaceSnapshot('recreate', searchSurface.content.messages));

      expect(session.state).toEqual({});
    });

    it('persists no state for a deleted surface', async () => {
      const session = createSession(baseConfig);
      await prompt(session, searchSurface, paginationWrite);
      await prompt(
        session,
        surfaceSnapshot('delete', [
          {version: '1.0', deleteSurface: {surfaceId: 'commerce-search-surface'}},
        ])
      );

      expect(session.serialize().state?.['commerce-search-surface']).toBeUndefined();
    });

    it('only grows its renderer stream', async () => {
      const session = createSession(baseConfig);
      const streams: (readonly unknown[])[] = [];
      session.subscribe(() => streams.push(session.a2uiMessages));

      await prompt(session, searchSurface);
      await prompt(session, answerSurface);

      for (let index = 1; index < streams.length; index++) {
        expect(streams[index].slice(0, streams[index - 1].length)).toEqual(streams[index - 1]);
      }
      expect(
        session.a2uiMessages
          .map((message) => (message['createSurface'] as {surfaceId?: string})?.surfaceId)
          .filter(Boolean)
      ).toEqual(['commerce-search-surface', 'answer-surface']);
    });

    it('leaves the active turn as it is when an action on an earlier surface fails', async () => {
      const session = createSession(baseConfig);
      await prompt(session, searchSurface);
      await prompt(session, answerSurface);
      callMock.mockImplementationOnce(async () => ({success: false, error: 'Bad gateway'}));

      await session.dispatchAction(selectPageMessage(2));

      expect(session.turns.map((turn) => turn.status)).toEqual(['complete', 'complete']);
      expect(session.actionError).toEqual({message: 'Bad gateway', ...PAGE_ACTION});
    });

    it('leaves the active turn as it is when an action on an earlier surface streams an error', async () => {
      const session = createSession(baseConfig);
      await prompt(session, searchSurface);
      await prompt(session, answerSurface);

      const stream = queueStream();
      const action = session.dispatchAction(selectPageMessage(2));
      await stream.opened;
      stream.emit({type: 'RUN_ERROR', message: 'Search failed'});
      stream.close();
      await action;

      expect(session.turns.map((turn) => turn.status)).toEqual(['complete', 'complete']);
      expect(session.actionError).toEqual({message: 'Search failed', ...PAGE_ACTION});
    });

    it("keeps the code of an action's RUN_ERROR on actionError", async () => {
      const session = createSession(baseConfig);
      await prompt(session, searchSurface);
      await prompt(session, answerSurface);

      const stream = queueStream();
      const action = session.dispatchAction(selectPageMessage(2));
      await stream.opened;
      stream.emit({
        type: 'RUN_ERROR',
        message: 'Upstream timed out',
        code: 'AGENT:UPSTREAM_TIMEOUT',
      });
      stream.close();
      await action;

      expect(session.actionError).toEqual({
        message: 'Upstream timed out',
        errorCode: 'AGENT:UPSTREAM_TIMEOUT',
        ...PAGE_ACTION,
      });
    });

    it('leaves the active turn as it is when an action on an earlier surface ends without a terminal event', async () => {
      const session = createSession(baseConfig);
      await prompt(session, searchSurface);
      await prompt(session, answerSurface);

      const stream = queueStream();
      const action = session.dispatchAction(selectPageMessage(2));
      await stream.opened;
      stream.close();
      await action;

      expect(session.turns.map((turn) => turn.status)).toEqual(['complete', 'complete']);
      expect(session.actionError).toEqual({
        message: 'Stream ended without a terminal event.',
        ...PAGE_ACTION,
      });
    });

    it('leaves the active turn as it is when building an action on an earlier surface throws', async () => {
      let throwing = false;
      const session = createSession({
        ...baseConfig,
        commerceContextProvider: () => {
          if (throwing) {
            throw new Error('No cart');
          }
          return {cart: []};
        },
      });
      await prompt(session, searchSurface);
      await prompt(session, answerSurface);
      throwing = true;

      await session.dispatchAction(selectPageMessage(2));

      expect(session.turns.map((turn) => turn.status)).toEqual(['complete', 'complete']);
      expect(session.actionError).toEqual({message: 'No cart', ...PAGE_ACTION});
    });

    async function cancelledPrompt(session: ReturnType<typeof createSession>) {
      const stream = queueStream();
      const turn = session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'cut'}});
      await stream.opened;
      session.cancel();
      await turn;
    }

    it('keeps a prompt turn cancelled when cancelled while awaiting data', async () => {
      const session = createSession(baseConfig);
      const stream = queueStream();
      const turn = session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'cut'}});
      await stream.opened;
      stream.emit({type: 'RUN_STARTED'});
      await flush();

      session.cancel();
      await turn;

      expect(session.turns[0]).toMatchObject({status: 'error', error: 'Cancelled'});
    });

    it('leaves a failed active turn failed when an action on an earlier surface finishes', async () => {
      const session = createSession(baseConfig);
      await prompt(session, searchSurface);
      await cancelledPrompt(session);
      const failedTurnId = session.turns[1].id;

      const stream = queueStream();
      const action = session.dispatchAction(selectPageMessage(2));
      await stream.opened;
      stream.emit({type: 'RUN_STARTED'});
      stream.emit(
        surfaceSnapshot('page', [
          {
            version: '1.0',
            updateDataModel: {
              surfaceId: 'commerce-search-surface',
              path: '/state/pagination_1',
              value: pagination,
            },
          },
        ])
      );
      stream.emit({type: 'RUN_FINISHED'});
      stream.close();
      await action;

      expect(session.turns.map((turn) => turn.status)).toEqual(['complete', 'error']);
      expect(session.turns[1].error).toBe('Cancelled');
      expect(session.actionError).toBeUndefined();
      expect(session.state).toEqual({
        'commerce-search-surface': {state: {pagination_1: pagination}},
      });

      const retried = queueStream();
      session.retry(failedTurnId);
      await retried.opened;
      expect(session.turns[1].status).toBe('streaming');
      retried.emit({type: 'RUN_FINISHED'});
      retried.close();
      await flush();
    });

    it('leaves a failed turn failed when an action on its own block finishes', async () => {
      const session = createSession(baseConfig);
      const first = queueStream();
      const turn = session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'go'}});
      await first.opened;
      first.emit(searchSurface);
      first.emit({type: 'RUN_ERROR', message: 'Agent crashed'});
      first.close();
      await turn;

      const stream = queueStream();
      const action = session.dispatchAction(selectPageMessage(2));
      await stream.opened;
      stream.emit({type: 'RUN_FINISHED'});
      stream.close();
      await action;

      expect(session.turns[0]).toMatchObject({status: 'error', error: 'Agent crashed'});
      const retried = queueStream();
      session.retry(session.turns[0].id);
      await retried.opened;
      expect(session.turns[0].status).toBe('streaming');
      retried.emit({type: 'RUN_FINISHED'});
      retried.close();
      await flush();
    });

    it('reports a failed action on a block of the active turn without failing the turn', async () => {
      const session = createSession(baseConfig);
      await prompt(session, searchSurface);
      callMock.mockImplementationOnce(async () => ({success: false, error: 'Bad gateway'}));

      await session.dispatchAction(selectPageMessage(2));

      expect(session.turns[0].status).toBe('complete');
      expect(session.actionError).toEqual({message: 'Bad gateway', ...PAGE_ACTION});
    });

    it('keeps the text of an action on an earlier surface out of the active turn', async () => {
      const session = createSession(baseConfig);
      await prompt(session, searchSurface);
      await prompt(session, answerSurface);

      const stream = queueStream();
      const action = session.dispatchAction(selectPageMessage(2));
      await stream.opened;
      stream.emit({type: 'TEXT_MESSAGE_START', messageId: 'm1', role: 'assistant'});
      stream.emit({type: 'TEXT_MESSAGE_CONTENT', messageId: 'm1', delta: 'page two'});
      stream.emit({type: 'RUN_FINISHED'});
      stream.close();
      await action;

      expect(session.turns[1].response.agent).toBeUndefined();
      expect(session.turns.map((turn) => turn.status)).toEqual(['complete', 'complete']);
    });
  });

  describe('snapshot', () => {
    it('returns the same frozen snapshot until the session state changes', () => {
      const session = createSession(baseConfig);

      const snapshot = session.getSnapshot();

      expect(session.getSnapshot()).toBe(snapshot);
      expect(Object.isFrozen(snapshot)).toBe(true);
      expect(snapshot).toEqual({
        turns: [],
        initialization: undefined,
        surfaces: [],
        a2uiMessages: [],
        state: {},
        request: undefined,
        actionError: undefined,
        concurrentRequests: [],
        concurrentFailures: [],
      });
    });

    it('holds what the session members hold, and is replaced as they change', async () => {
      const session = createSession(baseConfig);
      const {getSnapshot, subscribe} = session;
      const snapshots: ReturnType<typeof getSnapshot>[] = [];
      const unsubscribe = subscribe(() => {
        const snapshot = getSnapshot();
        if (snapshots.at(-1) !== snapshot) {
          snapshots.push(snapshot);
        }
      });

      const stream = queueStream();
      const turn = session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'shoes'}});
      await stream.opened;
      const streaming = getSnapshot();
      expect(streaming.turns).toBe(session.turns);
      expect(streaming.a2uiMessages).toBe(session.a2uiMessages);
      expect(streaming.request).toBe(session.request);

      stream.emit({type: 'RUN_FINISHED'});
      stream.close();
      await turn;
      unsubscribe();

      expect(getSnapshot().request).toBeUndefined();
      expect(getSnapshot().turns[0].status).toBe('complete');
      expect(new Set(snapshots).size).toBe(snapshots.length);
    });
  });

  describe('action request', () => {
    it('names the component that dispatched the action', async () => {
      const session = createSession(baseConfig);
      const search = queueStream();
      const turn = session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'shoes'}});
      await search.opened;
      search.emit(PAGINATION_SURFACE);
      search.emit({type: 'RUN_FINISHED'});
      search.close();
      await turn;

      const stream = queueStream();
      const action = session.dispatchAction(selectPageMessage(2));
      await stream.opened;

      expect(session.request).toEqual({
        kind: 'action',
        component: 'Pagination',
        name: 'selectPage',
        surfaceId: 'commerce-search-surface',
        sourceComponentId: 'pagination_1',
        turnId: session.turns[0].id,
      });
      stream.emit({type: 'RUN_FINISHED'});
      stream.close();
      await action;
    });
  });

  describe('actions that open a turn', () => {
    // The producer announces the turn-opening actions of the bar in the event metadata (ADR-019).
    const NEXT_ACTIONS_SURFACE = {
      type: 'ACTIVITY_SNAPSHOT',
      messageId: 'next-actions',
      activityType: 'a2ui-surface',
      metadata: {turnOpeningActions: {'next-actions-surface': ['selectAction']}},
      content: {
        messages: [
          {
            version: '1.0',
            createSurface: {
              surfaceId: 'next-actions-surface',
              components: [{id: 'root', component: 'NextActionsBar'}],
            },
          },
        ],
      },
    };

    const followUp = {
      name: 'selectAction',
      surfaceId: 'next-actions-surface',
      sourceComponentId: 'root',
      context: {actionId: 'more-jackets'},
    };

    async function answeredPrompt(session: ReturnType<typeof createSession>) {
      const stream = queueStream();
      const turn = session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'jackets'}});
      await stream.opened;
      stream.emit(NEXT_ACTIONS_SURFACE);
      stream.emit({type: 'RUN_FINISHED'});
      stream.close();
      await turn;
    }

    it('keeps an action the producer does not announce in the active turn', async () => {
      const session = createSession(baseConfig);
      const prompt = queueStream();
      const turn = session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'jackets'}});
      await prompt.opened;
      const {metadata: _, ...unannounced} = NEXT_ACTIONS_SURFACE;
      prompt.emit(unannounced);
      prompt.emit({type: 'RUN_FINISHED'});
      prompt.close();
      await turn;

      const stream = queueStream();
      const sent = session.dispatchAction(followUp);
      await stream.opened;
      stream.emit({type: 'RUN_FINISHED'});
      stream.close();
      await sent;

      expect(session.turns).toHaveLength(1);
    });

    it('opens a new streaming turn that records the action', async () => {
      const session = createSession(baseConfig);
      await answeredPrompt(session);

      const stream = queueStream();
      const sent = session.dispatchAction(followUp);
      await stream.opened;

      const [first, opened] = session.turns;
      expect(session.turns).toHaveLength(2);
      expect(first.status).toBe('complete');
      expect(opened.status).toBe('streaming');
      expect(opened.input).toEqual({
        action: {
          component: 'NextActionsBar',
          name: 'selectAction',
          surfaceId: 'next-actions-surface',
          sourceComponentId: 'root',
          context: {actionId: 'more-jackets'},
        },
      });
      expect(session.request).toMatchObject({
        kind: 'action',
        component: 'NextActionsBar',
        turnId: opened.id,
      });
      expect(callMock.mock.calls[1][0]).toMatchObject({
        message: null,
        action: {surfaceId: 'next-actions-surface', name: 'selectAction'},
      });

      stream.emit({type: 'TEXT_MESSAGE_START', messageId: 'm', role: 'assistant'});
      stream.emit({type: 'TEXT_MESSAGE_CONTENT', messageId: 'm', delta: 'More jackets'});
      stream.emit({type: 'RUN_FINISHED'});
      stream.close();
      await sent;

      expect(session.turns[1].status).toBe('complete');
      expect(session.turns[1].response.agent?.messages[0].content).toBe('More jackets');
      expect(session.turns[0].response.agent).toBeUndefined();
    });

    it('still sends an action from the turn the follow-up was sent from', async () => {
      const session = createSession(baseConfig);
      await answeredPrompt(session);
      const stream = queueStream();
      const sent = session.dispatchAction(followUp);
      await stream.opened;
      stream.emit({type: 'RUN_FINISHED'});
      stream.close();
      await sent;

      const again = queueStream();
      const sentAgain = session.dispatchAction(followUp);
      await again.opened;
      again.emit({type: 'RUN_FINISHED'});
      again.close();
      await sentAgain;

      expect(callMock).toHaveBeenCalledTimes(3);
      expect(session.turns).toHaveLength(3);
    });

    it('fails only its own turn when the action fails', async () => {
      const session = createSession(baseConfig);
      await answeredPrompt(session);
      callMock.mockImplementationOnce(async () => ({success: false, error: 'Bad gateway'}));

      await session.dispatchAction(followUp);

      expect(session.turns.map((turn) => [turn.status, turn.error])).toEqual([
        ['complete', undefined],
        ['error', 'Bad gateway'],
      ]);
    });

    it('marks its own turn as cancelled when cancelled', async () => {
      const session = createSession(baseConfig);
      await answeredPrompt(session);
      const stream = queueStream();
      const sent = session.dispatchAction(followUp);
      await stream.opened;

      session.cancel();
      stream.close();
      await sent;

      expect(session.turns.map((turn) => [turn.status, turn.error])).toEqual([
        ['complete', undefined],
        ['error', 'Cancelled'],
      ]);
    });

    it('sends the action again from its surface on retry', async () => {
      const session = createSession(baseConfig);
      await answeredPrompt(session);
      const failed = queueStream();
      const sent = session.dispatchAction(followUp);
      await failed.opened;
      failed.emit({type: 'RUN_ERROR', message: 'agent failed'});
      failed.close();
      await sent;
      const openedId = session.turns[1].id;
      expect(session.turns[1].status).toBe('error');

      const retried = queueStream();
      session.retry(openedId);
      await retried.opened;

      expect(session.turns[1]).toMatchObject({id: openedId, status: 'streaming'});
      expect(callMock.mock.calls.at(-1)?.[0]).toMatchObject({
        message: null,
        action: {
          surfaceId: 'next-actions-surface',
          name: 'selectAction',
          sourceComponentId: 'root',
          context: {actionId: 'more-jackets'},
        },
      });
      const retriedAction = (callMock.mock.calls.at(-1)?.[0] as {action: Record<string, unknown>})
        .action;
      expect(retriedAction).not.toHaveProperty('actionId');
      expect(retriedAction).not.toHaveProperty('wantResponse');
      retried.emit({type: 'RUN_FINISHED'});
      retried.close();
      await flush();
      expect(session.turns[1].status).toBe('complete');
    });

    it('keeps the action that opened a turn through serialization', async () => {
      const session = createSession(baseConfig);
      await answeredPrompt(session);
      const stream = queueStream();
      const sent = session.dispatchAction(followUp);
      await stream.opened;
      stream.emit({type: 'RUN_FINISHED'});
      stream.close();
      await sent;

      const restored = createSession({...baseConfig, sessionToRestore: session.serialize()});

      expect(restored.turns[1].input).toEqual(session.turns[1].input);
    });
  });

  describe('cancel during an in-flight stream', () => {
    it('stops the stream, retains the partial response, and sets the active turn to error', async () => {
      const session = createSession(baseConfig);

      const first = queueStream();
      const submitPromise = session.dispatchAction({
        name: 'submitPrompt',
        payload: {prompt: 'find shoes'},
      });
      await first.opened;

      // Fold a partial response before cancelling.
      first.emit({type: 'TEXT_MESSAGE_START', messageId: 'm1', role: 'assistant'});
      first.emit({type: 'TEXT_MESSAGE_CONTENT', messageId: 'm1', delta: 'partial'});
      await flush();

      expect(session.turns[0].response.agent?.messages).toEqual([
        {content: 'partial', role: 'assistant'},
      ]);
      expect(session.turns[0].status).toBe('streaming');

      session.cancel();
      await submitPromise;

      const turn = session.turns[0];
      expect(turn).toMatchObject({status: 'error', error: 'Cancelled', reason: 'cancelled'});
      expect(turn.errorCode).toBeUndefined();
      // Partial response already folded is retained.
      expect(turn.response.agent?.messages).toEqual([{content: 'partial', role: 'assistant'}]);
    });
  });

  describe('cancel with nothing in flight', () => {
    it('is a no-op when no turns exist', () => {
      const session = createSession(baseConfig);

      expect(session.turns).toEqual([]);
      session.cancel();
      expect(session.turns).toEqual([]);
      expect(callMock).not.toHaveBeenCalled();
    });

    it('is a no-op after the active turn has completed, leaving turns unchanged', async () => {
      const session = createSession(baseConfig);

      const first = queueStream();
      const submitPromise = session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'hi'}});
      await first.opened;
      first.emit({type: 'RUN_FINISHED'});
      first.close();
      await submitPromise;

      const completedTurn = session.turns[0];
      expect(completedTurn.status).toBe('complete');

      session.cancel();

      expect(session.turns).toHaveLength(1);
      expect(session.turns[0]).toBe(completedTurn);
      expect(session.turns[0].status).toBe('complete');
      expect(session.turns[0].reason).toBeUndefined();
    });
  });

  describe('retry on an error turn', () => {
    it('re-submits the errored turn input and sets its status to streaming', async () => {
      const session = createSession(baseConfig);

      // Drive the first turn to `error` via cancel.
      const first = queueStream();
      const submitPromise = session.dispatchAction({
        name: 'submitPrompt',
        payload: {prompt: 'find shoes'},
      });
      await first.opened;
      session.cancel();
      await submitPromise;

      const erroredTurn = session.turns[0];
      const turnId = erroredTurn.id;
      expect(erroredTurn.status).toBe('error');

      // Retry re-drives a stream carrying the original input.
      const retryStream = queueStream();
      session.retry(turnId);
      await retryStream.opened;

      expect(callMock).toHaveBeenCalledTimes(2);
      const retriedTurn = session.turns.find((turn) => turn.id === turnId);
      expect(retriedTurn?.status).toBe('streaming');
      expect(retriedTurn?.input.prompt).toBe('find shoes');
      // The re-submitted request carried the original prompt.
      const lastRequest = callMock.mock.calls[1][0] as {message: string | null};
      expect(lastRequest.message).toBe('find shoes');

      retryStream.emit({type: 'RUN_FINISHED'});
      retryStream.close();
      await flush();
    });

    async function erroredTurnId(session: ReturnType<typeof createSession>) {
      const first = queueStream();
      const submit = session.dispatchAction({
        name: 'submitPrompt',
        payload: {prompt: 'find shoes'},
      });
      await first.opened;
      session.cancel();
      await submit;
      return session.turns[0].id;
    }

    it('sends the turn once when retry() is called twice before it runs', async () => {
      const session = createSession(baseConfig);
      const turnId = await erroredTurnId(session);

      const retryStream = queueStream();
      session.retry(turnId);
      session.retry(turnId);
      await retryStream.opened;
      retryStream.emit({type: 'RUN_FINISHED'});
      retryStream.close();
      await flush();
      await flush();

      expect(callMock).toHaveBeenCalledTimes(2);
      expect(session.turns[0].status).toBe('complete');
      expect(session.request).toBeUndefined();
    });
  });

  describe('why a turn errored', () => {
    async function settledPrompt(
      session: ReturnType<typeof createSession>,
      events: Record<string, unknown>[],
      dropConnection = false
    ) {
      const stream = queueStream();
      const submit = session.dispatchAction({
        name: 'submitPrompt',
        payload: {prompt: 'find shoes'},
      });
      await stream.opened;
      for (const event of events) {
        stream.emit(event);
      }
      if (dropConnection) {
        await vi.waitFor(() => expect(session.turns.at(-1)?.status).not.toBe('streaming'));
        stream.error(new TypeError('network error'));
      } else {
        stream.close();
      }
      await submit;
      return session.turns.at(-1)!;
    }

    it('fails the turn with the code of a RUN_ERROR', async () => {
      const session = createSession(baseConfig);

      const turn = await settledPrompt(session, [
        {type: 'RUN_STARTED'},
        {type: 'RUN_ERROR', message: 'Timed out', code: 'AGENT:UPSTREAM_TIMEOUT'},
      ]);

      expect(turn).toMatchObject({
        status: 'error',
        error: 'Timed out',
        reason: 'failed',
        errorCode: 'AGENT:UPSTREAM_TIMEOUT',
      });
    });

    it('keeps the outcome of a terminal event when the connection drops after it', async () => {
      const session = createSession(baseConfig);

      const failed = await settledPrompt(
        session,
        [{type: 'RUN_ERROR', message: 'Timed out', code: 'AGENT:UPSTREAM_TIMEOUT'}],
        true
      );
      expect(failed).toMatchObject({
        status: 'error',
        error: 'Timed out',
        errorCode: 'AGENT:UPSTREAM_TIMEOUT',
      });

      const completed = await settledPrompt(session, [{type: 'RUN_FINISHED'}], true);
      expect(completed.status).toBe('complete');
    });

    it('fails the turn when the stream ends without a terminal event', async () => {
      const session = createSession(baseConfig);

      const turn = await settledPrompt(session, [{type: 'RUN_STARTED'}]);

      expect(turn).toMatchObject({
        status: 'error',
        error: 'Stream ended without a terminal event.',
        reason: 'failed',
      });
      expect(turn).not.toHaveProperty('errorCode');
    });

    it('clears error, reason and errorCode on retry', async () => {
      const session = createSession(baseConfig);
      const turn = await settledPrompt(session, [
        {type: 'RUN_ERROR', message: 'Timed out', code: 'AGENT:UPSTREAM_TIMEOUT'},
      ]);

      const retryStream = queueStream();
      session.retry(turn.id);
      await retryStream.opened;

      const retried = session.turns[0];
      expect(retried.status).toBe('streaming');
      expect(retried).not.toHaveProperty('error');
      expect(retried).not.toHaveProperty('reason');
      expect(retried).not.toHaveProperty('errorCode');

      retryStream.emit({type: 'RUN_FINISHED'});
      retryStream.close();
      await vi.waitFor(() => expect(session.request).toBeUndefined());

      expect(session.turns[0].status).toBe('complete');
      expect(session.turns[0]).not.toHaveProperty('reason');
    });
  });

  describe('retry no-op cases', () => {
    it('is a no-op for an unknown turnId and leaves turns unchanged', () => {
      const session = createSession(baseConfig);

      session.retry('does-not-exist');

      expect(session.turns).toEqual([]);
      expect(callMock).not.toHaveBeenCalled();
    });

    it('is a no-op for a completed (non-error) turn and leaves its status unchanged', async () => {
      const session = createSession(baseConfig);

      const first = queueStream();
      const submitPromise = session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'hi'}});
      await first.opened;
      first.emit({type: 'RUN_FINISHED'});
      first.close();
      await submitPromise;

      const completedTurn = session.turns[0];
      expect(completedTurn.status).toBe('complete');

      session.retry(completedTurn.id);

      // No re-submission occurred and the turn is untouched.
      expect(callMock).toHaveBeenCalledTimes(1);
      expect(session.turns).toHaveLength(1);
      expect(session.turns[0].status).toBe('complete');
    });

    it('is a no-op for an errored turn that is no longer the last one', async () => {
      const session = createSession(baseConfig);
      const first = queueStream();
      const failed = session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'first'}});
      await first.opened;
      session.cancel();
      await failed;
      const next = queueStream();
      const nextTurn = session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'second'}});
      await next.opened;
      next.emit({type: 'RUN_FINISHED'});
      next.close();
      await nextTurn;

      session.retry(session.turns[0].id);
      await flush();

      expect(callMock).toHaveBeenCalledTimes(2);
      expect(session.turns.map((turn) => turn.status)).toEqual(['error', 'complete']);
    });
  });

  describe('a context provider that throws while the request is built', () => {
    /** A session whose commerce context provider throws while `failing` is set. */
    function createSessionWithFlakyProvider() {
      const provider = {failing: true};
      const session = createSession({
        ...baseConfig,
        commerceContextProvider: () => {
          if (provider.failing) {
            throw new Error('boom');
          }
          return {cart: []};
        },
      });
      return {session, provider};
    }

    it('fails the prompt turn without sending, and the next prompt still goes through', async () => {
      const {session, provider} = createSessionWithFlakyProvider();

      await expect(
        session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'first'}})
      ).resolves.toBeUndefined();

      expect(callMock).not.toHaveBeenCalled();
      expect(session.turns).toHaveLength(1);
      expect(session.turns[0]).toMatchObject({status: 'error', error: 'boom', reason: 'failed'});

      provider.failing = false;
      const next = queueStream();
      const nextTurn = session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'second'}});
      await next.opened;

      expect(callMock).toHaveBeenCalledTimes(1);
      expect(session.turns).toHaveLength(2);
      expect(session.turns[1].status).toBe('streaming');

      next.emit({type: 'RUN_FINISHED'});
      next.close();
      await nextTurn;
    });

    it('fails a retried turn again while the provider keeps throwing', async () => {
      const {session} = createSessionWithFlakyProvider();
      await session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'find shoes'}});
      const turnId = session.turns[0].id;

      session.retry(turnId);
      await flush();

      expect(callMock).not.toHaveBeenCalled();
      expect(session.turns[0].status).toBe('error');
      expect(session.turns[0].error).toBe('boom');
    });

    it('lets retry re-drive the failed turn once the provider recovers', async () => {
      const {session, provider} = createSessionWithFlakyProvider();
      await session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'find shoes'}});
      const turnId = session.turns[0].id;

      provider.failing = false;
      const retryStream = queueStream();
      session.retry(turnId);
      await retryStream.opened;

      expect(session.turns[0].status).toBe('streaming');
      expect(callMock.mock.calls[0][0]).toMatchObject({message: 'find shoes', action: null});

      retryStream.emit({type: 'RUN_FINISHED'});
      retryStream.close();
      await flush();
      expect(session.turns[0].status).toBe('complete');
    });

    it('reports an action whose request throws while it is built, sending nothing', async () => {
      const {session, provider} = createSessionWithFlakyProvider();
      provider.failing = false;

      const first = queueStream();
      const firstTurn = session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'go'}});
      await first.opened;
      first.emit({
        type: 'ACTIVITY_SNAPSHOT',
        messageId: 'surface-activity',
        activityType: 'a2ui-surface',
        content: {
          messages: [
            {
              version: '1.0',
              createSurface: {
                surfaceId: 'commerce-search-surface',
                components: [
                  {id: 'root', component: 'CommerceSearch'},
                  {id: 'pagination_1', component: 'Pagination'},
                ],
              },
            },
          ],
        },
      });
      first.emit({type: 'RUN_FINISHED'});
      first.close();
      await firstTurn;

      provider.failing = true;
      await expect(
        session.dispatchAction({
          name: 'selectPage',
          surfaceId: 'commerce-search-surface',
          sourceComponentId: 'pagination_1',
          context: {page: 2},
        })
      ).resolves.toBeUndefined();

      expect(callMock).toHaveBeenCalledTimes(1);
      expect(session.turns[0].status).toBe('complete');
      expect(session.actionError).toEqual({message: 'boom', ...PAGE_ACTION});
    });
  });

  describe('request state', () => {
    async function seededSession() {
      const session = createSession(baseConfig);
      const seed = queueStream();
      const seedTurn = session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'go'}});
      await seed.opened;
      seed.emit(PAGINATION_SURFACE);
      seed.emit({type: 'RUN_FINISHED'});
      seed.close();
      await seedTurn;
      return session;
    }

    it('exposes the request being sent until it ends', async () => {
      const session = createSession(baseConfig);
      expect(session.request).toBeUndefined();

      const stream = queueStream();
      const turn = session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'go'}});
      expect(session.request).toEqual({kind: 'prompt', turnId: expect.any(String)});

      await stream.opened;
      stream.emit({type: 'RUN_FINISHED'});
      stream.close();
      await turn;

      expect(session.request).toBeUndefined();
    });

    it('never shows a withheld dispatch as the request in flight', async () => {
      const session = await seededSession();
      const seen: unknown[] = [];
      session.subscribe(() => seen.push(session.request));

      await session.dispatchAction({
        name: 'selectPage',
        surfaceId: 'commerce-search-surface',
        context: {},
      } as unknown as A2uiRendererAction);

      expect(seen).toEqual([]);
    });

    it('does not send a request cancelled by a listener as it is published', async () => {
      const session = await seededSession();
      const unsubscribe = session.subscribe(() => {
        if (session.request) {
          session.cancel();
        }
      });

      await session.dispatchAction(selectPageMessage(2));
      unsubscribe();

      expect(callMock).toHaveBeenCalledTimes(1);
      expect(session.request).toBeUndefined();
    });

    it('sends a dispatch made by a listener as the session goes idle', async () => {
      const session = await seededSession();
      const first = queueStream();
      const second = queueStream();
      let followUp: Promise<void> | undefined;
      const unsubscribe = session.subscribe(() => {
        if (!session.request && !followUp) {
          followUp = session.dispatchAction(selectPageMessage(3));
        }
      });

      const firstAction = session.dispatchAction(selectPageMessage(2));
      await first.opened;
      first.emit({type: 'RUN_FINISHED'});
      first.close();
      await firstAction;
      unsubscribe();

      expect(session.request).toEqual(
        expect.objectContaining({kind: 'action', name: 'selectPage'})
      );
      await second.opened;
      second.emit({type: 'RUN_FINISHED'});
      second.close();
      await followUp;

      expect(callMock).toHaveBeenCalledTimes(3);
      expect(session.request).toBeUndefined();
    });
  });

  describe('Gateway rejects a request as concurrent (409 AGENT:ACTION_IN_FLIGHT)', () => {
    const actionMessage = (page: number) => ({
      name: 'selectPage',
      surfaceId: 'commerce-search-surface',
      sourceComponentId: 'pagination_1',
      context: {page},
    });

    /** Completes a first turn carrying a Pagination surface, so `selectPage` can be issued. */
    async function seedSession() {
      const session = createSession(baseConfig);
      const seed = queueStream();
      const seedTurn = session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'go'}});
      await seed.opened;
      seed.emit({
        type: 'ACTIVITY_SNAPSHOT',
        messageId: 'surface-activity',
        activityType: 'a2ui-surface',
        content: {
          messages: [
            {
              version: '1.0',
              createSurface: {
                surfaceId: 'commerce-search-surface',
                components: [
                  {id: 'root', component: 'CommerceSearch'},
                  {id: 'pagination_1', component: 'Pagination'},
                ],
              },
            },
          ],
        },
      });
      seed.emit({type: 'RUN_FINISHED'});
      seed.close();
      await seedTurn;
      return session;
    }

    // 10 waits take 27.75 s and an 11th is cut to the 2.25 s left: 12 attempts in 30 s.
    const exhaustingConflicts = 12;

    const lastAction = () =>
      (callMock.mock.calls[callMock.mock.calls.length - 1][0] as {action: unknown}).action;

    beforeEach(() => {
      vi.useFakeTimers({toFake: ['setTimeout', 'clearTimeout', 'Date']});
      // No jitter: retries wait exactly 250, 500, 1000, 2000, then 4000 ms each.
      vi.spyOn(Math, 'random').mockReturnValue(0.5);
    });

    afterEach(() => {
      vi.useRealTimers();
      vi.restoreAllMocks();
    });

    it('resends a rejected action after a backoff and shows no error once it lands', async () => {
      const session = await seedSession();
      queueConflict();
      const stream = queueStream();

      const issued = session.dispatchAction(actionMessage(2));
      await vi.advanceTimersByTimeAsync(249);
      expect(callMock).toHaveBeenCalledTimes(2);
      expect(session.request).toMatchObject({kind: 'action', name: 'selectPage'});

      await vi.advanceTimersByTimeAsync(1);
      await stream.opened;
      expect(callMock).toHaveBeenCalledTimes(3);
      expect(lastAction()).toMatchObject({name: 'selectPage', context: {page: 2}});

      stream.emit({type: 'RUN_FINISHED'});
      stream.close();

      await issued;
      expect(session.turns[0].status).toBe('complete');
      expect(session.turns[0].error).toBeUndefined();
      expect(session.actionError).toBeUndefined();
    });

    it('fails the action without failing the turn once the retries run out', async () => {
      const session = await seedSession();
      for (let attempt = 0; attempt < exhaustingConflicts; attempt++) {
        queueConflict();
      }
      const listener = vi.fn();
      session.subscribe(listener);

      const issued = session.dispatchAction(actionMessage(2));
      await vi.advanceTimersByTimeAsync(30_000);

      await issued;
      expect(callMock).toHaveBeenCalledTimes(1 + exhaustingConflicts);
      expect(session.turns[0].status).toBe('complete');
      expect(session.turns[0].error).toBeUndefined();
      expect(session.actionError).toMatchObject({message: conflictError});
      expect(listener).toHaveBeenCalled();
    });

    it('clears the action error once the next action is sent', async () => {
      const session = await seedSession();
      for (let attempt = 0; attempt < exhaustingConflicts; attempt++) {
        queueConflict();
      }
      const failed = session.dispatchAction(actionMessage(2));
      await vi.advanceTimersByTimeAsync(30_000);
      await failed;
      expect(session.actionError).toMatchObject({message: conflictError});

      const stream = queueStream();
      const issued = session.dispatchAction(actionMessage(3));
      await vi.advanceTimersByTimeAsync(0);
      expect(callMock).toHaveBeenCalledTimes(2 + exhaustingConflicts);
      expect(session.actionError).toBeUndefined();

      stream.emit({type: 'RUN_FINISHED'});
      stream.close();
      await issued;
    });

    it('does not retry a 409 that is not AGENT:ACTION_IN_FLIGHT', async () => {
      const session = await seedSession();
      callMock.mockImplementationOnce(async () => ({success: false, error: 'HTTP 409: Conflict'}));

      const issued = session.dispatchAction(actionMessage(2));
      await vi.advanceTimersByTimeAsync(30_000);

      await issued;
      expect(callMock).toHaveBeenCalledTimes(2);
      expect(session.turns[0].status).toBe('complete');
      expect(session.actionError).toMatchObject({message: 'HTTP 409: Conflict'});
    });

    it('cancels the rejected action, leaving its turn complete, when cancel() lands during the wait', async () => {
      const session = await seedSession();
      queueConflict();
      const issued = session.dispatchAction(actionMessage(2));
      await vi.advanceTimersByTimeAsync(100);

      session.cancel();

      await issued;
      await vi.advanceTimersByTimeAsync(30_000);
      expect(callMock).toHaveBeenCalledTimes(2);
      expect(session.turns[0].status).toBe('complete');
      expect(session.turns[0].error).toBeUndefined();
    });

    it('marks a rejected prompt cancelled when cancel() lands during the wait', async () => {
      const session = createSession(baseConfig);
      queueConflict();
      const turn = session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'find shoes'}});
      await vi.advanceTimersByTimeAsync(100);

      session.cancel();
      await turn;

      expect(callMock).toHaveBeenCalledTimes(1);
      expect(session.turns[0]).toMatchObject({status: 'error', error: 'Cancelled'});
    });

    it('keeps a prompt cancelled when cancel() aborts it while it is being resent', async () => {
      const session = createSession(baseConfig);
      queueConflict();
      queueAbortableCall();
      const turn = session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'find shoes'}});
      await vi.advanceTimersByTimeAsync(250);
      expect(callMock).toHaveBeenCalledTimes(2);

      session.cancel();
      await turn;

      expect(session.turns[0]).toMatchObject({status: 'error', error: 'Cancelled'});
    });

    it('resends a rejected prompt while its turn keeps streaming', async () => {
      const session = createSession(baseConfig);
      queueConflict();
      const stream = queueStream();

      const turn = session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'find shoes'}});
      await vi.advanceTimersByTimeAsync(0);
      expect(session.turns[0].status).toBe('streaming');
      expect(session.turns[0].error).toBeUndefined();

      await vi.advanceTimersByTimeAsync(250);
      await stream.opened;
      expect(callMock).toHaveBeenCalledTimes(2);
      expect(callMock.mock.calls[1][0]).toMatchObject({message: 'find shoes', action: null});

      stream.emit({type: 'RUN_FINISHED'});
      stream.close();
      await turn;
      expect(session.turns[0].status).toBe('complete');
    });

    it('fails the prompt turn once the retries run out', async () => {
      const session = createSession(baseConfig);
      for (let attempt = 0; attempt < exhaustingConflicts; attempt++) {
        queueConflict();
      }

      const turn = session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'find shoes'}});
      await vi.advanceTimersByTimeAsync(30_000);
      await turn;

      expect(callMock).toHaveBeenCalledTimes(exhaustingConflicts);
      expect(session.turns[0]).toMatchObject({
        status: 'error',
        error: conflictError,
        reason: 'failed',
      });
      expect(session.actionError).toBeUndefined();
    });
  });

  describe('initialization (ADR-018)', () => {
    const shellConfig: SessionConfig = {...baseConfig, initialize: true};
    const SHELL_ID = 'ui-shell';
    const SHELL_PAGINATION_ID = 'shell_pagination';
    const SHELL_CHIPS_ID = 'shell_chips';

    const shellSurface = {
      type: 'ACTIVITY_SNAPSHOT',
      messageId: 'shell-activity',
      activityType: 'a2ui-surface',
      metadata: {turnOpeningActions: {[SHELL_ID]: ['selectAction']}},
      content: {
        messages: [
          {
            version: '1.0',
            createSurface: {
              surfaceId: SHELL_ID,
              catalogId: 'commerce',
              components: [
                {id: 'root', component: 'CommerceSearch'},
                {id: SHELL_PAGINATION_ID, component: 'Pagination'},
                {id: SHELL_CHIPS_ID, component: 'NextActionsBar'},
              ],
            },
          },
        ],
      },
    };

    const shellPage = {page: 1, pageSize: 24, totalEntries: 48, totalPages: 2};

    function shellPageUpdate(messageId: string) {
      return {
        type: 'ACTIVITY_SNAPSHOT',
        messageId,
        activityType: 'a2ui-surface',
        content: {
          messages: [
            {
              version: '1.0',
              updateDataModel: {
                surfaceId: SHELL_ID,
                path: `/state/${SHELL_PAGINATION_ID}`,
                value: shellPage,
              },
            },
          ],
        },
      };
    }

    function shellSelectPage(page: number) {
      return {
        name: 'selectPage',
        surfaceId: SHELL_ID,
        sourceComponentId: SHELL_PAGINATION_ID,
        context: {page},
      };
    }

    const shellChip = {
      name: 'selectAction',
      surfaceId: SHELL_ID,
      sourceComponentId: SHELL_CHIPS_ID,
      context: {actionId: 'trending'},
    };

    /** Creates a session whose `initialize` answers with the shell, and waits for it. */
    async function initializedSession() {
      const stream = queueStream();
      const session = createSession(shellConfig);
      await stream.opened;
      stream.emit({
        type: 'RUN_STARTED',
        conversationSessionId: 'gateway-session',
        conversationToken: 'gateway-token',
      });
      stream.emit(shellSurface);
      stream.emit({type: 'RUN_FINISHED'});
      stream.close();
      await vi.waitFor(() => expect(session.request).toBeUndefined());
      return session;
    }

    async function completePrompt(
      session: ReturnType<typeof createSession>,
      prompt: string,
      events: Record<string, unknown>[] = []
    ) {
      const stream = queueStream();
      const turn = session.dispatchAction({name: 'submitPrompt', payload: {prompt}});
      await stream.opened;
      for (const event of events) {
        stream.emit(event);
      }
      stream.emit({type: 'RUN_FINISHED'});
      stream.close();
      await turn;
    }

    it('sends initialize before any prompt, with no surface or source component', async () => {
      const stream = queueStream();
      const session = createSession(shellConfig);
      const requests: unknown[] = [];
      session.subscribe(() => requests.push(session.request));

      await stream.opened;

      expect(requests[0]).toEqual({kind: 'initialize'});
      const sent = callMock.mock.calls[0][0] as {message: unknown; action: Record<string, unknown>};
      expect(sent.message).toBeNull();
      expect(sent.action).toMatchObject({name: 'initialize', context: {}});
      expect('surfaceId' in sent.action).toBe(false);
      expect('sourceComponentId' in sent.action).toBe(false);
      expect(sent.action).not.toHaveProperty('actionId');
      expect(sent.action).not.toHaveProperty('wantResponse');
      expect(session.initialization).toEqual({activities: [], status: 'streaming'});

      stream.emit(shellSurface);
      stream.emit({type: 'RUN_FINISHED'});
      stream.close();
      await vi.waitFor(() => expect(session.request).toBeUndefined());

      expect(session.turns).toEqual([]);
      expect(session.initialization?.status).toBe('complete');
      expect(session.getSnapshot().initialization).toBe(session.initialization);
      expect(session.surfaces).toEqual([
        {surfaceId: SHELL_ID, rootComponentType: 'CommerceSearch', isLoading: false},
      ]);
      expect(session.a2uiMessages).toEqual(shellSurface.content.messages);
    });

    it('opens the next prompt with the session keys the initialization adopted', async () => {
      const session = await initializedSession();

      await completePrompt(session, 'find shoes');

      expect(callMock.mock.calls[1][0]).toMatchObject({
        message: 'find shoes',
        conversationSessionId: 'gateway-session',
        conversationToken: 'gateway-token',
      });
    });

    it('never sends initialize with initialize: false', async () => {
      const session = createSession(baseConfig);
      await flush();

      expect(callMock).not.toHaveBeenCalled();
      expect(session.initialization).toBeUndefined();
    });

    describe('restoring a session (ADR-018, as amended)', () => {
      const NEW_SHELL_ID = 'ui-shell-2';
      const ANSWER_ID = 'answer-1';

      const newShellSurface = JSON.parse(
        JSON.stringify(shellSurface).replaceAll(SHELL_ID, NEW_SHELL_ID)
      ) as typeof shellSurface;

      const answerSurface = {
        type: 'ACTIVITY_SNAPSHOT',
        messageId: 'answer-activity',
        activityType: 'a2ui-surface',
        content: {
          messages: [
            {
              version: '1.0',
              createSurface: {
                surfaceId: ANSWER_ID,
                catalogId: 'commerce',
                components: [
                  {id: 'root', component: 'CommerceSearch'},
                  {id: 'answer_pagination', component: 'Pagination'},
                  {id: 'answer_products', component: 'ProductList'},
                ],
              },
            },
            {
              version: '1.0',
              updateDataModel: {
                surfaceId: ANSWER_ID,
                path: '/state/answer_pagination',
                value: shellPage,
              },
            },
          ],
        },
      };

      const LATEST_ANSWER_ID = 'answer-2';

      const latestAnswerSurface = JSON.parse(
        JSON.stringify(answerSurface)
          .replaceAll(ANSWER_ID, LATEST_ANSWER_ID)
          .replace('answer-activity', 'latest-answer-activity')
      ) as typeof answerSurface;

      const answerSelectPage = {
        name: 'selectPage',
        surfaceId: ANSWER_ID,
        sourceComponentId: 'answer_pagination',
        context: {page: 2},
      };

      async function serializedConversation() {
        const session = await initializedSession();
        await completePrompt(session, 'first', [answerSurface]);
        await completePrompt(session, 'latest', [latestAnswerSurface]);
        callMock.mockReset();
        return session.serialize();
      }

      /** Restores `serialized` and answers its `initialize` with `keys` and a new shell. */
      async function resumed(
        serialized: SerializedSession,
        keys: Record<string, string>,
        shell: typeof shellSurface = newShellSurface
      ) {
        const stream = queueStream();
        const session = createSession({...shellConfig, sessionToRestore: serialized});
        const changes: number[] = [];
        session.subscribe(() => changes.push(session.getSnapshot().turns.length));
        await stream.opened;
        stream.emit({type: 'RUN_STARTED', ...keys});
        stream.emit(shell);
        stream.emit({type: 'RUN_FINISHED'});
        stream.close();
        await vi.waitFor(() => expect(session.request).toBeUndefined());
        return {session, changes};
      }

      it('resumes a session that has a token through initialize, at most once, with a live new shell', async () => {
        const {session} = await resumed(await serializedConversation(), {
          conversationSessionId: 'gateway-session',
          conversationToken: 'gateway-token',
        });
        await flush();

        expect(callMock).toHaveBeenCalledTimes(1);
        expect(callMock.mock.calls[0][0]).toMatchObject({
          action: {name: 'initialize'},
          conversationSessionId: 'gateway-session',
          conversationToken: 'gateway-token',
        });
        expect(session.turns.map((turn) => turn.input.prompt)).toEqual(['first', 'latest']);
        expect(session.surfaces).toEqual([
          {surfaceId: NEW_SHELL_ID, rootComponentType: 'CommerceSearch', isLoading: false},
          {
            surfaceId: ANSWER_ID,
            rootComponentType: 'CommerceSearch',
            isLoading: false,
            readOnly: true,
          },
          {surfaceId: LATEST_ANSWER_ID, rootComponentType: 'CommerceSearch', isLoading: false},
        ]);
        expect(session.turns[0].response.surfaces[0].readOnly).toBe(true);
        expect(session.turns[1].response.surfaces[0].readOnly).toBeUndefined();
        expect(session.a2uiMessages).toContainEqual({
          version: '1.0',
          deleteSurface: {surfaceId: SHELL_ID},
        });
        expect(session.state).not.toHaveProperty(SHELL_ID);

        callMock.mockReset();
        await session.dispatchAction(answerSelectPage);
        expect(callMock).not.toHaveBeenCalled();
        for (const action of [
          {...shellSelectPage(2), surfaceId: NEW_SHELL_ID},
          {...answerSelectPage, surfaceId: LATEST_ANSWER_ID},
        ]) {
          callMock.mockReset();
          const stream = queueStream();
          const sent = session.dispatchAction(action);
          await stream.opened;
          stream.emit({type: 'RUN_FINISHED'});
          stream.close();
          await sent;
          expect(callMock.mock.calls[0][0]).toMatchObject({
            action: {name: 'selectPage', surfaceId: action.surfaceId},
          });
        }
      });

      it.each([
        [
          'fails',
          () => {
            callMock.mockImplementationOnce(async () => ({success: false, error: 'Unavailable'}));
          },
        ],
        [
          'is cancelled',
          () => {
            queueStream();
          },
        ],
      ])(
        'keeps the restored shell when the resume %s before it sends anything',
        async (_, answer) => {
          const serialized = await serializedConversation();
          answer();
          const session = createSession({...shellConfig, sessionToRestore: serialized});
          await vi.waitFor(() => expect(callMock).toHaveBeenCalledTimes(1));
          session.cancel();
          await vi.waitFor(() => expect(session.request).toBeUndefined());

          expect(session.initialization?.status).toBe('error');
          expect(session.surfaces[0]).toEqual({
            surfaceId: SHELL_ID,
            rootComponentType: 'CommerceSearch',
            isLoading: false,
          });
          expect(session.serialize().initialization?.activities).toEqual(
            serialized.initialization?.activities
          );
        }
      );

      it('keeps the restored shell while a transient rejection of the resume is retried', async () => {
        const serialized = await serializedConversation();
        vi.useFakeTimers({toFake: ['setTimeout', 'clearTimeout', 'Date']});
        try {
          callMock.mockImplementationOnce(async () => ({
            success: false,
            error: 'Unavailable',
            transient: {},
          }));
          const stream = queueStream();
          const session = createSession({...shellConfig, sessionToRestore: serialized});
          await vi.advanceTimersByTimeAsync(0);

          expect(session.request).toEqual({kind: 'initialize'});
          expect(session.surfaces[0].surfaceId).toBe(SHELL_ID);
          await vi.advanceTimersByTimeAsync(2_000);
          stream.emit({
            type: 'RUN_STARTED',
            conversationSessionId: serialized.sessionId,
            conversationToken: serialized.sessionToken,
          });
          stream.emit(newShellSurface);
          stream.emit({type: 'RUN_FINISHED'});
          stream.close();
          await vi.advanceTimersByTimeAsync(0);

          expect(callMock).toHaveBeenCalledTimes(2);
          for (const [request] of callMock.mock.calls) {
            expect(request).toMatchObject({
              action: {name: 'initialize'},
              conversationSessionId: serialized.sessionId,
              conversationToken: serialized.sessionToken,
            });
          }
          expect(session.initialization?.status).toBe('complete');
          expect(session.turns.map((turn) => turn.input.prompt)).toEqual(['first', 'latest']);
          expect(session.surfaces[0].surfaceId).toBe(NEW_SHELL_ID);
        } finally {
          vi.useRealTimers();
        }
      });

      it('keeps the restored shell when a listener cancels the resume on its keys, mid-chunk', async () => {
        const serialized = await serializedConversation();
        const chunk = [
          {
            type: 'RUN_STARTED',
            conversationSessionId: 'gateway-session',
            conversationToken: 'renewed',
          },
          newShellSurface,
          {type: 'RUN_FINISHED'},
        ]
          .map((event) => `data: ${JSON.stringify(event)}\n\n`)
          .join('');
        callMock.mockImplementationOnce(async () => ({
          success: true,
          data: {
            stream: new ReadableStream<Uint8Array>({
              start(controller) {
                controller.enqueue(encoder.encode(chunk));
                controller.close();
              },
            }),
          },
        }));
        const session = createSession({...shellConfig, sessionToRestore: serialized});
        session.subscribe(() => {
          if (session.sessionToken === 'renewed') {
            session.cancel();
          }
        });
        await vi.waitFor(() => expect(callMock).toHaveBeenCalledTimes(1));
        await vi.waitFor(() => expect(session.request).toBeUndefined());

        expect(session.initialization?.status).toBe('error');
        expect(session.surfaces.map((surface) => surface.surfaceId)).toEqual([
          SHELL_ID,
          ANSWER_ID,
          LATEST_ANSWER_ID,
        ]);
        expect(session.a2uiMessages).not.toContainEqual({
          version: '1.0',
          deleteSurface: {surfaceId: SHELL_ID},
        });
      });

      it('drops the restored transcript when initialize answers with another session', async () => {
        const {session, changes} = await resumed(await serializedConversation(), {
          conversationSessionId: 'other-session',
          conversationToken: 'other-token',
        });

        expect(changes).toContain(0);
        expect(session.sessionId).toBe('other-session');
        expect(session.sessionToken).toBe('other-token');
        expect(session.turns).toEqual([]);
        expect(session.surfaces.map((surface) => surface.surfaceId)).toEqual([NEW_SHELL_ID]);
        expect(session.surfaces[0].readOnly).toBeUndefined();
        for (const surfaceId of [SHELL_ID, ANSWER_ID, LATEST_ANSWER_ID]) {
          expect(session.a2uiMessages).toContainEqual({
            version: '1.0',
            deleteSurface: {surfaceId},
          });
        }
        expect(session.serialize()).toMatchObject({turns: [], sessionId: 'other-session'});
        expect(session.serialize().activeTurnId).toBeUndefined();
        expect(session.serialize().state).toBeUndefined();
      });

      it('acts on the new shell when initialize answers with another session that reuses the shell id', async () => {
        const {session} = await resumed(
          await serializedConversation(),
          {conversationSessionId: 'other-session', conversationToken: 'other-token'},
          shellSurface
        );
        callMock.mockReset();

        const stream = queueStream();
        const sent = session.dispatchAction(shellSelectPage(2));
        await stream.opened;
        stream.emit({type: 'RUN_FINISHED'});
        stream.close();
        await sent;

        expect(callMock.mock.calls[0][0]).toMatchObject({
          action: {name: 'selectPage', surfaceId: SHELL_ID},
          conversationSessionId: 'other-session',
        });
      });

      it('never sends initialize with initialize: false, and refuses the actions of restored turns but their log-only ones (ADR-021)', async () => {
        const productClick = {
          name: 'productClick',
          surfaceId: ANSWER_ID,
          sourceComponentId: 'answer_products',
          context: {productId: 'wetsuit-1', position: 1},
        };
        const unannounced = createSession({
          ...baseConfig,
          sessionToRestore: await serializedConversation(),
        });
        await flush();
        await unannounced.dispatchAction(answerSelectPage);
        await unannounced.dispatchAction(productClick);

        expect(callMock).not.toHaveBeenCalled();
        expect(unannounced.initialization?.status).toBe('complete');
        expect(unannounced.surfaces.map((surface) => surface.readOnly)).toEqual([
          undefined,
          true,
          undefined,
        ]);

        const session = await initializedSession();
        await completePrompt(session, 'first', [
          {
            ...answerSurface,
            metadata: {concurrentActions: {[ANSWER_ID]: {productClick: {logOnly: true}}}},
          },
        ]);
        await completePrompt(session, 'latest', [latestAnswerSurface]);
        callMock.mockReset();
        const restored = createSession({...baseConfig, sessionToRestore: session.serialize()});
        await flush();
        await restored.dispatchAction(answerSelectPage);

        expect(callMock).not.toHaveBeenCalled();

        const stream = queueStream();
        const clicked = restored.dispatchAction(productClick);
        await stream.opened;
        stream.emit({type: 'RUN_STARTED'});
        stream.emit({type: 'RUN_FINISHED'});
        stream.close();
        await clicked;

        expect(callMock).toHaveBeenCalledTimes(1);
        expect(callMock.mock.calls[0][0]).toMatchObject({
          action: {name: 'productClick', surfaceId: ANSWER_ID},
        });
        expect(callMock.mock.calls[0][2]).toEqual({keepalive: true});
      });

      it('keeps live the last restored turn that created a surface, past a text-only answer', async () => {
        const session = await initializedSession();
        await completePrompt(session, 'wetsuits', [answerSurface]);
        await completePrompt(session, 'which one is warmest?');
        callMock.mockReset();
        const restored = createSession({...baseConfig, sessionToRestore: session.serialize()});

        expect(restored.surfaces.map((surface) => surface.readOnly)).toEqual([
          undefined,
          undefined,
        ]);
        const stream = queueStream();
        const sent = restored.dispatchAction(answerSelectPage);
        await stream.opened;
        stream.emit({type: 'RUN_FINISHED'});
        stream.close();
        await sent;
        expect(callMock.mock.calls[0][0]).toMatchObject({
          action: {name: 'selectPage', surfaceId: ANSWER_ID},
        });
      });

      it('retries a failed last restored turn, but not an earlier one opened from a read-only surface', async () => {
        const serialized = await serializedConversation();
        const failedTurn = (id: string) => ({
          id,
          input: {
            action: {
              component: 'Pagination',
              name: 'selectPage',
              surfaceId: ANSWER_ID,
              sourceComponentId: 'answer_pagination',
              context: {page: 2},
            },
          },
          status: 'error' as const,
          error: 'Agent failed',
          response: {activities: []},
        });
        serialized.turns.splice(1, 0, failedTurn('earlier-failed-turn'));
        serialized.turns.push(failedTurn('last-failed-turn'));
        const restored = createSession({...baseConfig, sessionToRestore: serialized});

        restored.retry('earlier-failed-turn');
        await flush();
        expect(callMock).not.toHaveBeenCalled();

        const stream = queueStream();
        restored.retry('last-failed-turn');
        await stream.opened;
        stream.emit({type: 'RUN_FINISHED'});
        stream.close();
        await vi.waitFor(() => expect(restored.request).toBeUndefined());

        expect(callMock).toHaveBeenCalledTimes(1);
        expect(callMock.mock.calls[0][0]).toMatchObject({
          action: {name: 'selectPage', surfaceId: ANSWER_ID},
        });
        expect(restored.turns.at(-1)?.status).toBe('complete');
      });

      it('keeps the last restored turn live after a new turn', async () => {
        const restored = createSession({
          ...baseConfig,
          sessionToRestore: await serializedConversation(),
        });
        const newAnswerSurface = JSON.parse(
          JSON.stringify(answerSurface)
            .replaceAll(ANSWER_ID, 'answer-3')
            .replace('answer-activity', 'new-answer-activity')
        ) as typeof answerSurface;

        await completePrompt(restored, 'next', [newAnswerSurface]);

        expect(restored.surfaces.map(({surfaceId, readOnly}) => [surfaceId, readOnly])).toEqual([
          [SHELL_ID, undefined],
          [ANSWER_ID, true],
          [LATEST_ANSWER_ID, undefined],
          ['answer-3', undefined],
        ]);
      });

      it('keeps the restored shell when a shell action follows a failed resume', async () => {
        const initialized = await initializedSession();
        callMock.mockReset();
        callMock.mockImplementationOnce(async () => ({success: false, error: 'Unavailable'}));
        const session = createSession({...shellConfig, sessionToRestore: initialized.serialize()});
        await vi.waitFor(() => expect(session.initialization?.status).toBe('error'));

        const stream = queueStream();
        const sent = session.dispatchAction(shellSelectPage(2));
        await stream.opened;
        stream.emit(shellPageUpdate('page-2'));
        stream.emit({type: 'RUN_FINISHED'});
        stream.close();
        await sent;

        expect(session.surfaces.map((surface) => surface.surfaceId)).toEqual([SHELL_ID]);
        expect(session.state).toHaveProperty(SHELL_ID);
      });

      it('keeps a placeholder the restored initialization left behind out while it resumes', async () => {
        const serialized = (await initializedSession()).serialize();
        callMock.mockReset();
        serialized.initialization = {
          status: 'streaming',
          activities: [
            ...(serialized.initialization?.activities ?? []),
            {
              id: 'placeholder-activity',
              kind: 'a2ui-surface',
              replace: false,
              payload: {
                messages: [
                  {
                    version: '1.0',
                    createSurface: {
                      surfaceId: 'carousel-placeholder',
                      catalogId: 'commerce',
                      components: [{id: 'root', component: 'ProductCarousel'}],
                      dataModel: {isLoading: true},
                    },
                  },
                ],
              },
            },
          ],
        };
        const stream = queueStream();
        const session = createSession({...shellConfig, sessionToRestore: serialized});
        await stream.opened;

        expect(session.surfaces.map((surface) => surface.surfaceId)).toEqual([SHELL_ID]);
        stream.close();
      });

      it('sends nothing to a replaced shell, even from a turn that updated it or a retry it opened, across restores', async () => {
        const initialized = await initializedSession();
        await completePrompt(initialized, 'first');
        const shellUpdate = queueStream();
        const updated = initialized.dispatchAction(shellSelectPage(2));
        await shellUpdate.opened;
        shellUpdate.emit({
          type: 'ACTIVITY_SNAPSHOT',
          messageId: 'shell-components',
          activityType: 'a2ui-surface',
          content: {
            messages: [
              {
                version: '1.0',
                updateComponents: {
                  surfaceId: SHELL_ID,
                  components: [{id: SHELL_PAGINATION_ID, component: 'Pagination'}],
                },
              },
            ],
          },
        });
        shellUpdate.emit({type: 'RUN_FINISHED'});
        shellUpdate.close();
        await updated;
        callMock.mockImplementationOnce(async () => ({success: false, error: 'Unavailable'}));
        await initialized.dispatchAction(shellChip);
        const failedTurnId = initialized.turns.at(-1)!.id;
        expect(initialized.turns.at(-1)!.status).toBe('error');
        callMock.mockReset();

        const keys = {conversationSessionId: 'gateway-session', conversationToken: 'gateway-token'};
        const {session} = await resumed(initialized.serialize(), keys);
        callMock.mockReset();
        await session.dispatchAction(shellSelectPage(3));
        session.retry(failedTurnId);
        await flush();

        expect(callMock).not.toHaveBeenCalled();

        const thirdShell = JSON.parse(
          JSON.stringify(shellSurface).replaceAll(SHELL_ID, 'ui-shell-3')
        ) as typeof shellSurface;
        const {session: restoredAgain} = await resumed(session.serialize(), keys, thirdShell);
        callMock.mockReset();
        await restoredAgain.dispatchAction(shellSelectPage(3));
        restoredAgain.retry(failedTurnId);
        await flush();

        expect(callMock).not.toHaveBeenCalled();
      });

      it('sends to a replaced shell the actions announced as log-only (ADR-021)', async () => {
        const initialized = await initializedSession();
        await completePrompt(initialized, 'first');
        const shellUpdate = queueStream();
        const updated = initialized.dispatchAction(shellSelectPage(2));
        await shellUpdate.opened;
        shellUpdate.emit({
          type: 'ACTIVITY_SNAPSHOT',
          messageId: 'shell-components',
          activityType: 'a2ui-surface',
          metadata: {concurrentActions: {[SHELL_ID]: {selectPage: {logOnly: true}}}},
          content: {
            messages: [
              {
                version: '1.0',
                updateComponents: {
                  surfaceId: SHELL_ID,
                  components: [{id: SHELL_PAGINATION_ID, component: 'Pagination'}],
                },
              },
            ],
          },
        });
        shellUpdate.emit({type: 'RUN_FINISHED'});
        shellUpdate.close();
        await updated;

        const keys = {conversationSessionId: 'gateway-session', conversationToken: 'gateway-token'};
        const {session} = await resumed(initialized.serialize(), keys);
        callMock.mockReset();
        const stream = queueStream();
        const sent = session.dispatchAction(shellSelectPage(3));
        await stream.opened;
        stream.emit({type: 'RUN_STARTED'});
        stream.emit({type: 'RUN_FINISHED'});
        stream.close();
        await sent;

        expect(callMock).toHaveBeenCalledTimes(1);
        expect(callMock.mock.calls[0][0]).toMatchObject({
          action: {name: 'selectPage', surfaceId: SHELL_ID},
        });
        expect(callMock.mock.calls[0][2]).toEqual({keepalive: true});
      });

      it('restores a turn whose surface activity holds a null message', async () => {
        const initialized = await initializedSession();
        await completePrompt(initialized, 'first');
        const serialized = initialized.serialize();
        serialized.turns.at(-1)!.response.activities.push({
          id: 'null-message-activity',
          kind: 'a2ui-surface',
          replace: false,
          payload: {messages: [null]},
        });
        callMock.mockReset();

        const restored = createSession({
          ...shellConfig,
          initialize: false,
          sessionToRestore: serialized,
        });

        expect(restored.turns).toHaveLength(1);
      });

      describe('what a restore and a resume keep', () => {
        let warn: MockInstance<typeof console.warn>;

        beforeEach(() => {
          warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        });

        const warnings = () => warn.mock.calls.map(([message]) => message);

        it('keeps the restored shell when an action streams into the initialization of a session that does not resume', async () => {
          const serialized = (await initializedSession()).serialize();
          callMock.mockReset();
          const session = createSession({
            ...shellConfig,
            initialize: false,
            sessionToRestore: serialized,
          });

          const stream = queueStream();
          const sent = session.dispatchAction(shellSelectPage(2));
          await stream.opened;
          stream.emit(shellPageUpdate('page-2'));
          stream.emit({type: 'RUN_FINISHED'});
          stream.close();
          await sent;

          expect(session.surfaces.map((surface) => surface.surfaceId)).toEqual([SHELL_ID]);
          expect(session.state[SHELL_ID]).toBeDefined();
        });

        it('keeps the restored shell until the resume streams its first activity', async () => {
          const serialized = (await initializedSession()).serialize();
          callMock.mockReset();
          const stream = queueStream();
          const session = createSession({...shellConfig, sessionToRestore: serialized});
          await stream.opened;

          stream.emit({
            type: 'RUN_STARTED',
            conversationSessionId: 'gateway-session',
            conversationToken: 'gateway-token',
          });
          await flush();
          expect(session.surfaces.map((surface) => surface.surfaceId)).toEqual([SHELL_ID]);

          stream.emit(newShellSurface);
          await flush();
          expect(session.surfaces.map((surface) => surface.surfaceId)).toEqual([NEW_SHELL_ID]);
          stream.emit({type: 'RUN_FINISHED'});
          stream.close();
          await vi.waitFor(() => expect(session.request).toBeUndefined());
        });

        it('replaces the restored shell once, keeping what the resume streams after it', async () => {
          const serialized = (await initializedSession()).serialize();
          callMock.mockReset();
          const stream = queueStream();
          const session = createSession({...shellConfig, sessionToRestore: serialized});
          await stream.opened;
          stream.emit(newShellSurface);
          stream.emit({
            ...shellPageUpdate('new-shell-page'),
            content: {
              messages: [
                {
                  version: '1.0',
                  updateDataModel: {
                    surfaceId: NEW_SHELL_ID,
                    path: `/state/${SHELL_PAGINATION_ID}`,
                    value: shellPage,
                  },
                },
              ],
            },
          });
          stream.emit({type: 'RUN_FINISHED'});
          stream.close();
          await vi.waitFor(() => expect(session.request).toBeUndefined());

          expect(session.surfaces.map((surface) => surface.surfaceId)).toEqual([NEW_SHELL_ID]);
          expect(session.initialization?.activities.map((activity) => activity.id)).toEqual([
            'shell-activity',
            'new-shell-page',
          ]);
          expect(Object.keys(session.state)).toEqual([NEW_SHELL_ID]);
        });

        it('keeps the new shell when another session answers the resume with its keys last', async () => {
          const serialized = await serializedConversation();
          const stream = queueStream();
          const session = createSession({...shellConfig, sessionToRestore: serialized});
          await stream.opened;
          stream.emit(newShellSurface);
          stream.emit({
            ...shellPageUpdate('new-shell-page'),
            content: {
              messages: [
                {
                  version: '1.0',
                  updateDataModel: {
                    surfaceId: NEW_SHELL_ID,
                    path: `/state/${SHELL_PAGINATION_ID}`,
                    value: shellPage,
                  },
                },
              ],
            },
          });
          stream.emit({
            type: 'RUN_FINISHED',
            conversationSessionId: 'other-session',
            conversationToken: 'other-token',
          });
          stream.close();
          await vi.waitFor(() => expect(session.request).toBeUndefined());

          expect(session.turns).toEqual([]);
          expect(session.surfaces.map((surface) => surface.surfaceId)).toEqual([NEW_SHELL_ID]);
          expect(Object.keys(session.state)).toEqual([NEW_SHELL_ID]);
          const deleted = session.a2uiMessages.flatMap((message) => {
            const surfaceId = (message as {deleteSurface?: {surfaceId: string}}).deleteSurface
              ?.surfaceId;
            return surfaceId === undefined ? [] : [surfaceId];
          });
          expect(deleted.sort()).toEqual([ANSWER_ID, LATEST_ANSWER_ID, SHELL_ID].sort());
        });

        it('resumes a restored session that has a token and no initialization', async () => {
          const prompted = createSession(baseConfig);
          await completePrompt(prompted, 'first', [
            {
              type: 'RUN_STARTED',
              conversationSessionId: 'gateway-session',
              conversationToken: 'gateway-token',
            },
          ]);
          const serialized = prompted.serialize();
          expect(serialized.initialization).toBeUndefined();
          callMock.mockReset();

          const stream = queueStream();
          const session = createSession({...shellConfig, sessionToRestore: serialized});
          await stream.opened;
          expect(session.initialization).toEqual({activities: [], status: 'streaming'});
          stream.emit(newShellSurface);
          stream.emit({type: 'RUN_FINISHED'});
          stream.close();
          await vi.waitFor(() => expect(session.request).toBeUndefined());

          expect(session.initialization?.status).toBe('complete');
          expect(session.surfaces.map((surface) => surface.surfaceId)).toEqual([NEW_SHELL_ID]);
          expect(warnings()).toEqual([]);
        });

        it('withholds an action when a restored session has neither an active turn nor an initialization', async () => {
          const prompted = createSession(baseConfig);
          await completePrompt(prompted, 'first', [answerSurface]);
          const serialized = prompted.serialize();
          delete serialized.activeTurnId;
          callMock.mockReset();

          const session = createSession({...baseConfig, sessionToRestore: serialized});
          await session.dispatchAction(answerSelectPage);

          expect(callMock).not.toHaveBeenCalled();
          expect(session.request).toBeUndefined();
        });

        it('warns which restored surface refuses an action, and why', async () => {
          const {session} = await resumed(await serializedConversation(), {
            conversationSessionId: 'gateway-session',
            conversationToken: 'gateway-token',
          });
          callMock.mockReset();

          await session.dispatchAction(answerSelectPage);
          await session.dispatchAction(shellSelectPage(2));

          expect(callMock).not.toHaveBeenCalled();
          expect(warnings()).toEqual([
            `[converse] dispatchAction: surface "${ANSWER_ID}" is a restored, read-only one; nothing sent.`,
            `[converse] dispatchAction: node "${SHELL_PAGINATION_ID}" on surface "${SHELL_ID}" resolves to no component; nothing sent.`,
          ]);
        });

        it('warns that a shell a resume replaced takes no action, even from a turn that updated it', async () => {
          const initialized = await initializedSession();
          await completePrompt(initialized, 'first', [
            {
              type: 'ACTIVITY_SNAPSHOT',
              messageId: 'shell-components',
              activityType: 'a2ui-surface',
              content: {
                messages: [
                  {
                    version: '1.0',
                    updateComponents: {
                      surfaceId: SHELL_ID,
                      components: [{id: SHELL_PAGINATION_ID, component: 'Pagination'}],
                    },
                  },
                ],
              },
            },
          ]);
          callMock.mockReset();
          const {session} = await resumed(initialized.serialize(), {
            conversationSessionId: 'gateway-session',
            conversationToken: 'gateway-token',
          });
          callMock.mockReset();

          await session.dispatchAction(shellSelectPage(2));

          expect(callMock).not.toHaveBeenCalled();
          expect(warnings()).toEqual([
            `[converse] dispatchAction: surface "${SHELL_ID}" is a shell the resume replaced; nothing sent.`,
          ]);
        });

        it('refuses to retry a turn opened from a shell that a resume replaced, across restores, and says so', async () => {
          const initialized = await initializedSession();
          callMock.mockImplementationOnce(async () => ({success: false, error: 'Unavailable'}));
          await initialized.dispatchAction(shellChip);
          const failedTurnId = initialized.turns.at(-1)!.id;
          expect(initialized.turns.at(-1)).toMatchObject({
            status: 'error',
            input: {action: {surfaceId: SHELL_ID}},
          });
          callMock.mockReset();
          const keys = {
            conversationSessionId: 'gateway-session',
            conversationToken: 'gateway-token',
          };
          const {session} = await resumed(initialized.serialize(), keys);
          callMock.mockReset();

          const restoredAgain = createSession({
            ...shellConfig,
            initialize: false,
            sessionToRestore: session.serialize(),
          });
          restoredAgain.retry(failedTurnId);
          await flush();

          expect(callMock).not.toHaveBeenCalled();
          expect(warnings()).toEqual([
            `[converse] retry: surface "${SHELL_ID}" is a shell the resume replaced; nothing sent.`,
          ]);
        });

        it('takes actions on the live shell of a restored session whose turns updated it', async () => {
          const initialized = await initializedSession();
          await completePrompt(initialized, 'first', [
            {
              type: 'ACTIVITY_SNAPSHOT',
              messageId: 'shell-components',
              activityType: 'a2ui-surface',
              content: {
                messages: [
                  {
                    version: '1.0',
                    updateComponents: {
                      surfaceId: SHELL_ID,
                      components: [{id: SHELL_PAGINATION_ID, component: 'Pagination'}],
                    },
                  },
                ],
              },
            },
          ]);
          callMock.mockReset();
          const session = createSession({
            ...shellConfig,
            initialize: false,
            sessionToRestore: initialized.serialize(),
          });

          const stream = queueStream();
          const sent = session.dispatchAction(shellSelectPage(2));
          await stream.opened;
          stream.emit({type: 'RUN_FINISHED'});
          stream.close();
          await sent;

          expect(callMock).toHaveBeenCalledTimes(1);
          expect(warnings()).toEqual([]);
        });

        it('reads only surface activities for the surfaces a restored turn created', async () => {
          const initialized = await initializedSession();
          await completePrompt(initialized, 'first', [answerSurface]);
          await completePrompt(initialized, 'second', [
            {
              type: 'ACTIVITY_SNAPSHOT',
              messageId: 'progress',
              activityType: 'progress',
              content: {
                messages: [
                  {version: '1.0', createSurface: {surfaceId: 'not-a-surface', components: []}},
                ],
              },
            },
          ]);
          callMock.mockReset();

          const restored = createSession({
            ...shellConfig,
            initialize: false,
            sessionToRestore: initialized.serialize(),
          });

          expect(
            restored.surfaces.find((surface) => surface.surfaceId === ANSWER_ID)?.readOnly
          ).toBeUndefined();
        });

        it('keeps live the surfaces of the last restored turn that created one, past a turn that only updated them', async () => {
          const initialized = await initializedSession();
          await completePrompt(initialized, 'first', [answerSurface]);
          await completePrompt(initialized, 'second', [
            {
              type: 'ACTIVITY_SNAPSHOT',
              messageId: 'answer-update',
              activityType: 'a2ui-surface',
              content: {
                messages: [
                  {
                    version: '1.0',
                    updateDataModel: {
                      surfaceId: ANSWER_ID,
                      path: '/state/answer_pagination',
                      value: {...shellPage, page: 2},
                    },
                  },
                ],
              },
            },
          ]);
          callMock.mockReset();

          const restored = createSession({
            ...shellConfig,
            initialize: false,
            sessionToRestore: initialized.serialize(),
          });

          expect(restored.surfaces.find((surface) => surface.surfaceId === ANSWER_ID)).toEqual({
            surfaceId: ANSWER_ID,
            rootComponentType: 'CommerceSearch',
            isLoading: false,
          });
        });
      });

      it('never sends initialize for a restored session without a token', async () => {
        const initialized = await initializedSession();
        callMock.mockReset();

        const restored = createSession({
          ...shellConfig,
          sessionToRestore: {...initialized.serialize(), sessionToken: undefined},
        });
        await flush();

        expect(callMock).not.toHaveBeenCalled();
        expect(restored.surfaces).toEqual(initialized.surfaces);
      });
    });

    it('does not send initialize after a prompt dispatched in the same task', async () => {
      const stream = queueStream();
      const session = createSession(shellConfig);
      const turn = session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'first'}});
      await stream.opened;
      stream.emit({type: 'RUN_FINISHED'});
      stream.close();
      await turn;
      await flush();

      expect(callMock).toHaveBeenCalledTimes(1);
      expect(session.initialization).toBeUndefined();
    });

    it('records a failed initialize without retrying, and the first prompt still opens the session', async () => {
      callMock.mockImplementationOnce(async () => ({success: false, error: 'Unknown action'}));
      const session = createSession(shellConfig);
      await vi.waitFor(() => expect(session.initialization?.status).toBe('error'));

      expect(session.initialization).toEqual({
        activities: [],
        status: 'error',
        error: 'Unknown action',
        reason: 'failed',
      });
      expect(session.request).toBeUndefined();

      await completePrompt(session, 'find shoes');

      expect(callMock).toHaveBeenCalledTimes(2);
      expect(session.turns[0].status).toBe('complete');
    });

    describe('retrying a failed initialize', () => {
      const transientError = 'Server error: The Coveo platform is experiencing issues.';

      function queueTransient(): void {
        callMock.mockImplementationOnce(async () => ({
          success: false,
          error: transientError,
          transient: {},
        }));
      }

      function finishShell(stream: ControllableStream): void {
        stream.emit({
          type: 'RUN_STARTED',
          conversationSessionId: 'gateway-session',
          conversationToken: 'gateway-token',
        });
        stream.emit(shellSurface);
        stream.emit({type: 'RUN_FINISHED'});
        stream.close();
      }

      const sentActionName = (call: number) =>
        (callMock.mock.calls[call][0] as {action: {name: string} | null}).action?.name;

      const dispatchPrompt = (session: ReturnType<typeof createSession>) =>
        session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'find shoes'}});

      beforeEach(() => {
        vi.useFakeTimers({toFake: ['setTimeout', 'clearTimeout', 'Date']});
        // No jitter: transient retries wait exactly 500, then 1000 ms.
        vi.spyOn(Math, 'random').mockReturnValue(0.5);
      });

      afterEach(() => {
        vi.useRealTimers();
        vi.restoreAllMocks();
      });

      /** Creates a session whose automatic `initialize` fails for good. */
      async function failedSession() {
        callMock.mockImplementationOnce(async () => ({success: false, error: 'Unknown action'}));
        const session = createSession(shellConfig);
        await vi.advanceTimersByTimeAsync(0);
        expect(session.initialization?.status).toBe('error');
        return session;
      }

      it('retries a transient rejection of the automatic initialize after a backoff', async () => {
        queueTransient();
        const stream = queueStream();
        const session = createSession(shellConfig);

        await vi.advanceTimersByTimeAsync(499);
        expect(callMock).toHaveBeenCalledTimes(1);
        expect(session.initialization).toEqual({activities: [], status: 'streaming'});

        await vi.advanceTimersByTimeAsync(1);
        expect(sentActionName(1)).toBe('initialize');
        finishShell(stream);
        await vi.advanceTimersByTimeAsync(0);
        expect(session.initialization?.status).toBe('complete');
        expect(session.surfaces.map((surface) => surface.surfaceId)).toEqual([SHELL_ID]);
      });

      it('records the last error after 3 attempts', async () => {
        queueTransient();
        queueTransient();
        queueTransient();
        const session = createSession(shellConfig);

        await vi.advanceTimersByTimeAsync(10_000);

        expect(callMock).toHaveBeenCalledTimes(3);
        expect(session.initialization).toMatchObject({status: 'error', error: transientError});
        expect(session.request).toBeUndefined();
      });

      it('does not retry once the stream has started', async () => {
        const stream = queueStream();
        const session = createSession(shellConfig);
        await stream.opened;

        stream.emit({type: 'RUN_STARTED'});
        stream.error(new Error('connection reset'));
        await vi.advanceTimersByTimeAsync(10_000);

        expect(session.initialization?.status).toBe('error');
        expect(callMock).toHaveBeenCalledTimes(1);
      });

      it('stops retrying when cancelled during the wait', async () => {
        queueTransient();
        const session = createSession(shellConfig);
        await vi.advanceTimersByTimeAsync(100);

        session.cancel();
        await vi.advanceTimersByTimeAsync(10_000);

        expect(callMock).toHaveBeenCalledTimes(1);
        expect(session.initialization).toMatchObject({status: 'error', error: 'Cancelled'});
      });

      it.each([
        ['during the first attempt', 100, () => queueAbortableCall()],
        ['during the wait', 100, () => queueTransient()],
        [
          'during the retried attempt',
          500,
          () => {
            queueTransient();
            queueAbortableCall();
          },
        ],
        [
          'once the retried initialize streams',
          500,
          () => {
            queueTransient();
            queueStream().emit({type: 'RUN_STARTED', conversationToken: 'gateway-token'});
          },
        ],
      ])('withholds a prompt dispatched %s', async (_label, at, queueInitialize) => {
        queueInitialize();
        const session = createSession(shellConfig);
        await vi.advanceTimersByTimeAsync(at);
        const calls = callMock.mock.calls.length;

        await dispatchPrompt(session);

        expect(session.request).toEqual({kind: 'initialize'});
        expect(session.initialization?.status).toBe('streaming');
        expect(session.turns).toEqual([]);
        expect(callMock).toHaveBeenCalledTimes(calls);
      });

      it('retryInitialization sends initialize again from a fresh streaming run, without retrying it', async () => {
        const session = await failedSession();
        const stream = queueStream();

        session.retryInitialization();

        expect(session.initialization).toEqual({activities: [], status: 'streaming'});
        expect(session.request).toEqual({kind: 'initialize'});
        expect(sentActionName(1)).toBe('initialize');
        finishShell(stream);
        await vi.advanceTimersByTimeAsync(0);
        expect(session.initialization?.status).toBe('complete');
        expect(session.surfaces.map((surface) => surface.surfaceId)).toEqual([SHELL_ID]);

        const again = await failedSession();
        queueTransient();
        again.retryInitialization();
        await vi.advanceTimersByTimeAsync(10_000);
        expect(again.initialization).toMatchObject({status: 'error', error: transientError});
      });

      it('retries the initialize of a session created with its keys, carrying them every time', async () => {
        const keys = {
          sessionId: '0b5b8e0e-4f1a-4c51-9d3c-5d2f9f6e8a11',
          sessionToken: 'token-of-session',
        };
        queueTransient();
        callMock.mockImplementationOnce(async () => ({success: false, error: 'Unknown action'}));
        const session = createSession({...shellConfig, ...keys});
        await vi.advanceTimersByTimeAsync(10_000);
        expect(session.initialization?.status).toBe('error');
        const stream = queueStream();

        session.retryInitialization();
        finishShell(stream);
        await vi.advanceTimersByTimeAsync(0);

        expect(callMock).toHaveBeenCalledTimes(3);
        for (const [request] of callMock.mock.calls) {
          expect(request).toMatchObject({
            action: {name: 'initialize'},
            conversationSessionId: keys.sessionId,
            conversationToken: keys.sessionToken,
          });
        }
        expect(session.initialization?.status).toBe('complete');
      });

      describe('which contracts open the session (converse-schema ADR-033)', () => {
        const contractsWith = (...members: z.ZodObject[]) =>
          z.discriminatedUnion('component', [
            PaginationSchema,
            ...members,
          ]) as unknown as ContractsSchema;
        const shellWithActions = (actions: z.ZodObject) =>
          z.strictObject({component: z.literal('SessionShell'), actions: actions.optional()});
        const productView = z.strictObject({
          payload: z.strictObject({productId: z.string()}),
        });

        const withSessionShell: [string, ContractsSchema][] = [
          ['a SessionShell that declares initialize', contractsWith(SessionShellSchema)],
          [
            'a SessionShell that declares page actions only',
            contractsWith(shellWithActions(z.strictObject({productView}))),
          ],
          [
            'a SessionShell that declares no actions',
            contractsWith(z.strictObject({component: z.literal('SessionShell')})),
          ],
          [
            "a SessionShell whose initialize doesn't accept an empty payload",
            contractsWith(
              shellWithActions(
                z.strictObject({
                  initialize: z.strictObject({payload: z.strictObject({locale: z.string()})}),
                })
              )
            ),
          ],
        ];

        it.each(withSessionShell)('sends initialize with %s', async (_, contracts) => {
          queueStream();
          const session = createSession({...baseConfig, contracts, initialize: undefined});
          await vi.advanceTimersByTimeAsync(0);

          expect(callMock).toHaveBeenCalledTimes(1);
          expect(sentActionName(0)).toBe('initialize');
          expect(session.request).toEqual({kind: 'initialize'});
        });

        it.each(withSessionShell)(
          'retryInitialization sends initialize with %s',
          async (_, contracts) => {
            queueStream();
            const interrupted = createSession(shellConfig);
            await vi.advanceTimersByTimeAsync(0);
            const session = createSession({
              ...baseConfig,
              contracts,
              sessionToRestore: interrupted.serialize(),
            });
            expect(session.initialization?.status).toBe('error');
            const stream = queueStream();

            session.retryInitialization();

            expect(sentActionName(1)).toBe('initialize');
            finishShell(stream);
            await vi.advanceTimersByTimeAsync(0);
            expect(session.initialization?.status).toBe('complete');
          }
        );

        it('throws with no SessionShell, unless initialize is false', () => {
          const contracts = contractsWith();

          expect(() => createSession({...baseConfig, contracts, initialize: undefined})).toThrow(
            /^Sending initialize requires contracts that declare SessionShell\. Pass initialize: false/
          );
          expect(() => createSession({...baseConfig, contracts, initialize: false})).not.toThrow();
          expect(callMock).not.toHaveBeenCalled();
        });

        it('throws from retryInitialization with no SessionShell', async () => {
          queueStream();
          const interrupted = createSession(shellConfig);
          await vi.advanceTimersByTimeAsync(0);
          const session = createSession({
            ...baseConfig,
            contracts: contractsWith(),
            sessionToRestore: interrupted.serialize(),
          });
          expect(session.initialization?.status).toBe('error');

          expect(() => session.retryInitialization()).toThrow(
            /^Sending initialize requires contracts that declare SessionShell\.$/
          );
          expect(session.initialization?.status).toBe('error');
          expect(callMock).toHaveBeenCalledTimes(1);
        });
      });

      it('retryInitialization sends initialize from a session restored while initialize was in flight', async () => {
        queueStream();
        const interrupted = createSession(shellConfig);
        await vi.advanceTimersByTimeAsync(0);
        const session = createSession({...shellConfig, sessionToRestore: interrupted.serialize()});
        await vi.advanceTimersByTimeAsync(0);
        expect(session.initialization?.status).toBe('error');
        expect(callMock).toHaveBeenCalledTimes(1);
        const stream = queueStream();

        session.retryInitialization();

        expect(session.initialization).toEqual({activities: [], status: 'streaming'});
        expect(sentActionName(1)).toBe('initialize');
        finishShell(stream);
        await vi.advanceTimersByTimeAsync(0);
        expect(session.initialization?.status).toBe('complete');
      });

      it.each<[string, () => Promise<ReturnType<typeof createSession>>]>([
        [
          'without an initialization',
          async () => {
            const session = createSession(baseConfig);
            await vi.advanceTimersByTimeAsync(0);
            return session;
          },
        ],
        [
          'while the initialization streams',
          async () => {
            queueStream();
            const session = createSession(shellConfig);
            await vi.advanceTimersByTimeAsync(0);
            return session;
          },
        ],
        [
          'once the initialization is complete',
          async () => {
            const stream = queueStream();
            const session = createSession(shellConfig);
            await vi.advanceTimersByTimeAsync(0);
            finishShell(stream);
            await vi.advanceTimersByTimeAsync(0);
            return session;
          },
        ],
        [
          'while another request is in flight',
          async () => {
            const session = await failedSession();
            queueStream();
            void dispatchPrompt(session);
            return session;
          },
        ],
      ])('retryInitialization does nothing %s', async (_label, setUp) => {
        const session = await setUp();
        const {initialization, request} = session;
        const calls = callMock.mock.calls.length;

        session.retryInitialization();

        expect(session.initialization).toBe(initialization);
        expect(session.request).toBe(request);
        expect(callMock).toHaveBeenCalledTimes(calls);
      });
    });

    it('keeps the initialization cancelled when cancelled while awaiting data', async () => {
      const stream = queueStream();
      const session = createSession(shellConfig);
      await stream.opened;
      stream.emit({type: 'RUN_STARTED', conversationToken: 'gateway-token'});
      await flush();

      session.cancel();
      await vi.waitFor(() => expect(session.request).toBeUndefined());

      expect(session.initialization).toMatchObject({
        status: 'error',
        error: 'Cancelled',
        reason: 'cancelled',
      });
    });

    it('marks the initialization cancelled when cancelled in flight', async () => {
      const stream = queueStream();
      const session = createSession(shellConfig);
      await stream.opened;

      session.cancel();
      stream.close();
      await vi.waitFor(() => expect(session.request).toBeUndefined());

      expect(session.initialization).toEqual({
        activities: [],
        status: 'error',
        error: 'Cancelled',
        reason: 'cancelled',
      });
      expect(session.turns).toEqual([]);
      expect(callMock).toHaveBeenCalledTimes(1);
    });

    it('records an action dispatched before the first turn with the initialization', async () => {
      const session = await initializedSession();

      const actionStream = queueStream();
      const action = session.dispatchAction(shellSelectPage(1));
      await actionStream.opened;

      expect(session.request).toEqual({
        kind: 'action',
        component: 'Pagination',
        name: 'selectPage',
        surfaceId: SHELL_ID,
        sourceComponentId: SHELL_PAGINATION_ID,
      });

      actionStream.emit({type: 'RUN_STARTED'});
      actionStream.emit(shellPageUpdate('shell-page'));
      actionStream.emit({type: 'RUN_FINISHED'});
      actionStream.close();
      await action;

      expect(session.turns).toEqual([]);
      expect(session.initialization?.activities.map((activity) => activity.id)).toEqual([
        'shell-activity',
        'shell-page',
      ]);
      expect(session.initialization?.status).toBe('complete');
      expect(session.state[SHELL_ID]).toEqual({state: {[SHELL_PAGINATION_ID]: shellPage}});
    });

    it('leaves the initialization as it is and sets actionError when an action before the first turn fails', async () => {
      const session = await initializedSession();
      const actionStream = queueStream();
      const action = session.dispatchAction(shellSelectPage(1));
      await actionStream.opened;
      actionStream.emit({type: 'RUN_ERROR', message: 'Suggestions unavailable'});
      actionStream.close();
      await action;

      expect(session.initialization?.status).toBe('complete');
      expect(session.actionError).toEqual({
        message: 'Suggestions unavailable',
        component: 'Pagination',
        name: 'selectPage',
        surfaceId: SHELL_ID,
        sourceComponentId: SHELL_PAGINATION_ID,
      });
    });

    it('sends an action on a surface the initialization created, several turns later', async () => {
      const session = await initializedSession();
      await completePrompt(session, 'first', [PAGINATION_SURFACE]);
      await completePrompt(session, 'second');

      const actionStream = queueStream();
      const action = session.dispatchAction(shellSelectPage(1));
      await actionStream.opened;

      expect(session.request).toEqual({
        kind: 'action',
        component: 'Pagination',
        name: 'selectPage',
        surfaceId: SHELL_ID,
        sourceComponentId: SHELL_PAGINATION_ID,
        turnId: session.turns[1].id,
      });
      expect(callMock.mock.calls[3][0]).toMatchObject({
        message: null,
        action: {
          name: 'selectPage',
          surfaceId: SHELL_ID,
          sourceComponentId: SHELL_PAGINATION_ID,
          context: {page: 1},
        },
      });

      actionStream.emit(shellPageUpdate('shell-page'));
      actionStream.emit({type: 'RUN_FINISHED'});
      actionStream.close();
      await action;

      expect(session.state[SHELL_ID]).toEqual({state: {[SHELL_PAGINATION_ID]: shellPage}});
      expect(session.turns[1].response.activities.map((activity) => activity.id)).toEqual([
        'shell-page',
      ]);
      expect(session.turns.map((turn) => turn.status)).toEqual(['complete', 'complete']);
    });

    it('validates and applies a later turn update to a surface the initialization created', async () => {
      const session = await initializedSession();
      await completePrompt(session, 'first');

      await completePrompt(session, 'second', [shellPageUpdate('shell-page')]);

      expect(session.state[SHELL_ID]).toEqual({state: {[SHELL_PAGINATION_ID]: shellPage}});
      expect(session.surfaces.map((surface) => surface.surfaceId)).toEqual([SHELL_ID]);
      expect(session.turns.map((turn) => turn.response.surfaces)).toEqual([[], []]);
    });

    it('leaves the active turn as it is and sets actionError when an action on the shell fails', async () => {
      const session = await initializedSession();
      await completePrompt(session, 'first');

      callMock.mockImplementationOnce(async () => ({success: false, error: 'Bad gateway'}));
      await session.dispatchAction(shellSelectPage(1));

      expect(session.turns.map((turn) => turn.status)).toEqual(['complete']);
      expect(session.actionError).toEqual({
        message: 'Bad gateway',
        component: 'Pagination',
        name: 'selectPage',
        surfaceId: SHELL_ID,
        sourceComponentId: SHELL_PAGINATION_ID,
      });
    });

    it('opens the first turn for an action the shell announces as turn-opening', async () => {
      const session = await initializedSession();

      const stream = queueStream();
      const sent = session.dispatchAction(shellChip);
      await stream.opened;

      expect(session.turns).toHaveLength(1);
      expect(session.turns[0].input.action).toMatchObject({
        component: 'NextActionsBar',
        surfaceId: SHELL_ID,
      });
      expect(session.request).toMatchObject({kind: 'action', turnId: session.turns[0].id});
      stream.emit({type: 'RUN_FINISHED'});
      stream.close();
      await sent;

      expect(session.turns[0].status).toBe('complete');
      expect(session.initialization?.activities).toHaveLength(1);
    });

    it('opens a new turn for an action the shell announces as turn-opening, several turns later', async () => {
      const session = await initializedSession();
      await completePrompt(session, 'first');
      await completePrompt(session, 'second');

      const stream = queueStream();
      const sent = session.dispatchAction(shellChip);
      await stream.opened;
      stream.emit({type: 'RUN_FINISHED'});
      stream.close();
      await sent;

      expect(session.turns.map((turn) => turn.input.prompt ?? turn.input.action?.name)).toEqual([
        'first',
        'second',
        'selectAction',
      ]);
    });

    it('refuses to restore a session serialized in format 6, and sends nothing', async () => {
      const session = await initializedSession();
      await completePrompt(session, 'first', [shellPageUpdate('shell-page')]);
      const v6 = {...session.serialize(), version: 6} as unknown as SerializedSession;
      callMock.mockClear();

      expect(() => createSession({...shellConfig, sessionToRestore: v6})).toThrow(
        UnsupportedSerializedSessionVersionError
      );
      await Promise.resolve();
      expect(callMock).not.toHaveBeenCalled();
    });

    it('refuses to restore a session serialized with another catalogId, and sends nothing', async () => {
      const session = await initializedSession();
      await completePrompt(session, 'first', [shellPageUpdate('shell-page')]);
      const serialized = session.serialize();
      callMock.mockClear();

      expect(() =>
        createSession({...shellConfig, catalogId: 'catalog-2', sessionToRestore: serialized})
      ).toThrow(SerializedSessionCatalogIdMismatchError);
      await Promise.resolve();
      expect(callMock).not.toHaveBeenCalled();
    });

    it('serializes the trimmed catalogId, and restores it in a session that declares the same one', () => {
      const untrimmed = {...baseConfig, catalogId: ' catalog-1\n'};
      const serialized = createSession(untrimmed).serialize();

      expect(serialized.catalogId).toBe('catalog-1');
      expect(() => createSession({...untrimmed, sessionToRestore: serialized})).not.toThrow();
    });

    it('round-trips the initialization, the turns and the session state through serialized format 8', async () => {
      const session = await initializedSession();
      await completePrompt(session, 'first', [shellPageUpdate('shell-page')]);

      const serialized = session.serialize();
      const restored = createSession({...shellConfig, sessionToRestore: serialized});

      expect(serialized.version).toBe(8);
      expect(serialized.initialization).toEqual({
        activities: session.initialization?.activities,
        status: 'complete',
      });
      expect(restored.initialization).toEqual(session.initialization);
      expect(restored.turns).toEqual(session.turns);
      expect(restored.surfaces).toEqual(session.surfaces);
      expect(restored.state).toEqual(session.state);
      expect(restored.a2uiMessages).toEqual(session.a2uiMessages);
    });

    it('restores an initialization persisted mid-stream as interrupted', async () => {
      const stream = queueStream();
      const session = createSession(shellConfig);
      await stream.opened;
      stream.emit({type: 'RUN_STARTED', conversationToken: 'gateway-token'});
      stream.emit(shellSurface);
      await vi.waitFor(() => expect(session.initialization?.activities).toHaveLength(1));

      const restored = createSession({...shellConfig, sessionToRestore: session.serialize()});

      expect(restored.initialization).toMatchObject({
        status: 'error',
        error: 'Stream was interrupted',
        reason: 'failed',
      });
      expect(restored.a2uiMessages).toEqual(session.a2uiMessages);
      session.cancel();
      stream.close();
    });
  });
});

describe('createSession session keys', () => {
  const SESSION_ID = '0b5b8e0e-4f1a-4c51-9d3c-5d2f9f6e8a11';
  const SESSION_TOKEN = 'token-of-session';
  const PROMPT = {name: 'submitPrompt', payload: {prompt: 'find shoes'}} as const;

  /** Answers every call with a stream that sends `events` and then ends. */
  function answerWith(...events: Record<string, unknown>[]): void {
    callMock.mockImplementation(async () => ({
      success: true,
      data: {
        stream: new ReadableStream<Uint8Array>({
          start(controller) {
            for (const event of events) {
              controller.enqueue(sseFrame(event));
            }
            controller.close();
          },
        }),
      },
    }));
  }

  function answerWithKeys(sessionId: string, sessionToken: string): void {
    answerWith(
      {type: 'RUN_STARTED', conversationSessionId: sessionId, conversationToken: sessionToken},
      PAGINATION_SURFACE,
      {type: 'RUN_FINISHED'}
    );
  }

  function failNextWith(failure: {error: string; status?: number; unsent?: true}): void {
    callMock.mockImplementationOnce(async () => ({success: false, ...failure}) as never);
  }

  function sent(): Record<string, unknown>[] {
    return callMock.mock.calls.map(([request]) => request as Record<string, unknown>);
  }

  function config(overrides: Partial<SessionConfig> = {}): SessionConfig {
    return {...baseConfig, ...overrides};
  }

  beforeEach(() => {
    callMock.mockReset();
    answerWithKeys(SESSION_ID, 'token-1');
  });

  it.each<[string, Partial<SessionConfig>, string]>([
    ['a sessionId that is not a UUID', {sessionId: 'session-1'}, 'UUID'],
    ['a sessionToken without a sessionId', {sessionToken: SESSION_TOKEN}, 'sessionId with'],
    ['a blank sessionToken', {sessionId: SESSION_ID, sessionToken: ' '}, 'non-blank'],
    ['an empty sessionToken', {sessionId: SESSION_ID, sessionToken: ''}, 'non-blank'],
    [
      'a sessionId with a sessionToRestore',
      {sessionId: SESSION_ID, sessionToRestore: createSession(config()).serialize()},
      'not both',
    ],
  ])('throws on %s', (_, overrides, message) => {
    expect(() => createSession(config(overrides))).toThrow(message);
  });

  describe('without keys', () => {
    it('exposes no keys, and sends none, until the endpoint sends them', async () => {
      answerWithKeys('session-1', 'token-1');
      const session = createSession(config());

      expect(session.sessionId).toBeUndefined();
      expect(session.sessionToken).toBeUndefined();
      await session.dispatchAction(PROMPT);
      await session.dispatchAction(PROMPT);

      expect(sent()[0].conversationSessionId).toBeUndefined();
      expect(sent()[1]).toMatchObject({
        conversationSessionId: 'session-1',
        conversationToken: 'token-1',
      });
      expect(session.sessionId).toBe('session-1');
      expect(session.sessionToken).toBe('token-1');
    });

    it('exposes the keys of a restored session, and keeps them when a request fails', async () => {
      answerWith({type: 'RUN_ERROR', message: 'Agent failed'});
      const session = createSession(
        config({
          sessionToRestore: {
            ...createSession(config()).serialize(),
            sessionId: 'session-1',
            sessionToken: 'token-1',
          },
        })
      );

      expect(session.sessionId).toBe('session-1');
      await session.dispatchAction(PROMPT);

      expect(session.sessionId).toBe('session-1');
      expect(session.sessionToken).toBe('token-1');
    });

    it('drops a restored id that has no token when the first request fails before the token', async () => {
      const serialized = createSession(config({sessionId: SESSION_ID})).serialize();
      answerWith({type: 'RUN_ERROR', message: 'Agent failed'});
      const session = createSession(config({sessionToRestore: serialized}));
      await session.dispatchAction(PROMPT);

      expect(session.sessionId).toBeUndefined();
      answerWithKeys('session-1', 'token-1');
      session.retry(session.turns[0].id);
      await flush();

      expect(sent()[0]).toMatchObject({conversationSessionId: SESSION_ID});
      expect(sent()[1].conversationSessionId).toBeUndefined();
      expect(session.sessionId).toBe('session-1');
    });
  });

  describe('with a sessionId alone', () => {
    it('exposes and serializes the id right after creation, before any request', () => {
      const session = createSession(config({sessionId: SESSION_ID}));

      expect(session.sessionId).toBe(SESSION_ID);
      expect(session.sessionToken).toBeUndefined();
      expect(createSession(config({sessionToRestore: session.serialize()})).sessionId).toBe(
        SESSION_ID
      );
      expect(callMock).not.toHaveBeenCalled();
    });

    it('sends the id on initialize and every request after it', async () => {
      const session = createSession(config({sessionId: SESSION_ID, initialize: true}));
      await flush();
      await session.dispatchAction(PROMPT);
      await session.dispatchAction(selectPageMessage(2));

      expect(sent().map((request) => (request.action as {name: string} | null)?.name)).toEqual([
        'initialize',
        undefined,
        'selectPage',
      ]);
      expect(sent()[0].conversationToken).toBeUndefined();
      for (const request of sent()) {
        expect(request).toMatchObject({conversationSessionId: SESSION_ID});
      }
    });

    it('gives the id up when the first prompt fails before the token, so the retry lets the endpoint assign one', async () => {
      answerWith({type: 'RUN_ERROR', message: 'Agent failed'});
      const session = createSession(config({sessionId: SESSION_ID}));
      await session.dispatchAction(PROMPT);

      expect(session.sessionId).toBeUndefined();
      answerWithKeys('session-1', 'token-1');
      session.retry(session.turns[0].id);
      await flush();

      expect(sent()[0]).toMatchObject({conversationSessionId: SESSION_ID});
      expect(sent()[1].conversationSessionId).toBeUndefined();
      expect(session.sessionId).toBe('session-1');
    });

    it('gives the id up when the first prompt is cancelled before the token', async () => {
      queueStream();
      const session = createSession(config({sessionId: SESSION_ID}));
      const first = session.dispatchAction(PROMPT);
      await flush();
      session.cancel();
      await first;

      expect(session.sessionId).toBeUndefined();
      answerWithKeys('session-1', 'token-1');
      await session.dispatchAction(PROMPT);

      expect(sent()[1].conversationSessionId).toBeUndefined();
      expect(session.sessionId).toBe('session-1');
    });

    it('keeps the id after a later failure once the endpoint sent the token', async () => {
      const session = createSession(config({sessionId: SESSION_ID}));
      await session.dispatchAction(PROMPT);
      answerWith({type: 'RUN_ERROR', message: 'Agent failed'});

      await session.dispatchAction(PROMPT);
      await session.dispatchAction(PROMPT);

      expect(session.turns[1].status).toBe('error');
      expect(session.sessionId).toBe(SESSION_ID);
      expect(sent()[2]).toMatchObject({
        conversationSessionId: SESSION_ID,
        conversationToken: 'token-1',
      });
    });

    it.each([429, 503, 400, 409])(
      'keeps the id when the endpoint refuses the first prompt with a %i, so the retry sends it again',
      async (status) => {
        failNextWith({error: `HTTP ${status}`, status});
        const session = createSession(config({sessionId: SESSION_ID}));
        await session.dispatchAction(PROMPT);

        expect(session.sessionId).toBe(SESSION_ID);
        session.retry(session.turns[0].id);
        await flush();

        expect(sent().at(-1)).toMatchObject({conversationSessionId: SESSION_ID});
        expect(session.sessionId).toBe(SESSION_ID);
      }
    );

    it.each([
      ['drops', 'no response', undefined, 'session-1'],
      ['drops', 'a 502', 502, 'session-1'],
      ['drops', 'a 504', 504, 'session-1'],
      ['keeps', 'a 503', 503, SESSION_ID],
    ])(
      '%s the id before retrying an initialize that got %s',
      async (_verb, _label, status, retriedId) => {
        vi.useFakeTimers({toFake: ['setTimeout', 'clearTimeout', 'Date']});
        try {
          callMock.mockImplementationOnce(
            async () => ({success: false, error: 'Unavailable', status, transient: {}}) as never
          );
          answerWithKeys(retriedId, 'token-1');
          const session = createSession(config({sessionId: SESSION_ID, initialize: true}));
          await vi.advanceTimersByTimeAsync(1000);

          expect(sent()[0]).toMatchObject({conversationSessionId: SESSION_ID});
          expect(sent()[1].conversationSessionId).toBe(
            retriedId === SESSION_ID ? SESSION_ID : undefined
          );
          expect(session.sessionId).toBe(retriedId);
        } finally {
          vi.useRealTimers();
        }
      }
    );

    it('keeps the id when the endpoint refuses initialize, so the next request sends it again', async () => {
      failNextWith({error: 'HTTP 429', status: 429});
      const session = createSession(config({sessionId: SESSION_ID, initialize: true}));
      await flush();

      expect(session.initialization?.status).toBe('error');
      expect(session.sessionId).toBe(SESSION_ID);
      await session.dispatchAction(PROMPT);

      expect(sent()[1]).toMatchObject({conversationSessionId: SESSION_ID});
    });

    it.each<[string, {error: string; status?: number; unsent?: true}, string | undefined]>([
      ['drops the id after a 403', {error: 'HTTP 403', status: 403}, undefined],
      ['drops the id after no response', {error: 'Network error'}, undefined],
      ['keeps the id when never sent', {error: 'Config error', unsent: true}, SESSION_ID],
    ])('%s on the first prompt', async (_, failure, expected) => {
      failNextWith(failure);
      const session = createSession(config({sessionId: SESSION_ID}));

      await session.dispatchAction(PROMPT);

      expect(session.sessionId).toBe(expected);
    });
  });

  describe('with a sessionId and a sessionToken', () => {
    const keys = {sessionId: SESSION_ID, sessionToken: SESSION_TOKEN};

    it('exposes and serializes both keys right after creation, before any request', () => {
      const session = createSession(config(keys));

      expect(session.sessionId).toBe(SESSION_ID);
      expect(session.sessionToken).toBe(SESSION_TOKEN);
      expect(session.serialize()).toMatchObject(keys);
      expect(callMock).not.toHaveBeenCalled();
    });

    it('continues the session with a single initialize that carries both keys', async () => {
      answerWithKeys(SESSION_ID, SESSION_TOKEN);
      const session = createSession(config({...keys, initialize: true}));
      await flush();
      await flush();

      expect(sent()).toHaveLength(1);
      expect(sent()[0]).toMatchObject({
        action: {name: 'initialize', context: {}},
        conversationSessionId: SESSION_ID,
        conversationToken: SESSION_TOKEN,
      });
      expect(session.initialization?.status).toBe('complete');
    });

    it.each([false, true])(
      'sends both keys on a first prompt, and no initialize, with initialize: %s',
      async (initialize) => {
        answerWithKeys(SESSION_ID, SESSION_TOKEN);
        const session = createSession(config({...keys, initialize}));

        await session.dispatchAction(PROMPT);
        await flush();

        expect(sent()).toEqual([
          expect.objectContaining({
            action: null,
            conversationSessionId: SESSION_ID,
            conversationToken: SESSION_TOKEN,
          }),
        ]);
        expect(session.initialization).toBeUndefined();
      }
    );

    it.each([
      ['a 403', {error: 'HTTP 403', status: 403}],
      ['no response', {error: 'Network error'}],
    ])('keeps both keys when the first request gets %s', async (_, failure) => {
      failNextWith(failure);
      const session = createSession(config(keys));

      await session.dispatchAction(PROMPT);

      expect(session.sessionId).toBe(SESSION_ID);
      expect(session.sessionToken).toBe(SESSION_TOKEN);
    });

    it.each([
      ['fails', {type: 'RUN_ERROR', message: 'Agent failed'}],
      ['finishes', {type: 'RUN_FINISHED'}],
    ])(
      'drops a replacement id whose token never came when the request %s, so the endpoint assigns one',
      async (_, end) => {
        const newId = '7c9e6679-7425-40de-944b-e07fc1f90ae7';
        answerWith({type: 'RUN_STARTED', conversationSessionId: newId}, end);
        const session = createSession(config(keys));
        await session.dispatchAction(PROMPT);

        expect(session.sessionId).toBeUndefined();
        expect(session.sessionToken).toBeUndefined();
        answerWithKeys(SESSION_ID, 'token-1');
        await session.dispatchAction(PROMPT);

        expect(sent()[1].conversationSessionId).toBeUndefined();
        expect(sent()[1].conversationToken).toBeUndefined();
      }
    );

    it('adopts the new keys the endpoint answers with, and sends them next', async () => {
      const newId = '7c9e6679-7425-40de-944b-e07fc1f90ae7';
      answerWithKeys(newId, 'new-token');
      const session = createSession(config({...keys, initialize: true}));
      await flush();
      await flush();

      expect(session.sessionId).toBe(newId);
      expect(session.sessionToken).toBe('new-token');
      await session.dispatchAction(PROMPT);

      expect(sent()[1]).toMatchObject({
        conversationSessionId: newId,
        conversationToken: 'new-token',
      });
    });
  });
});

describe('createSession with the final A2-UI 1.0 stream (stand-in Breadbox contract)', () => {
  /**
   * `@coveo/converse` does not depend on `@coveo/converse-schema`, so this Breadbox contract is a
   * hand-written stand-in. It uses the facet and component id pattern of the schema release that
   * accepts snake_case ids, so snake_case and hyphenated ids both pass.
   */
  const ID_PATTERN = /^[a-z][a-z0-9_-]*$/;
  const BreadboxSchema = z.strictObject({
    component: z.literal('Breadbox'),
    state: z
      .strictObject({
        facets: z.array(
          z.strictObject({
            facetId: z.string().regex(ID_PATTERN),
            displayName: z.string(),
            values: z.array(z.strictObject({value: z.string(), state: z.literal('selected')})),
          })
        ),
      })
      .optional(),
    actions: z
      .strictObject({
        deselect: z.strictObject({
          payload: z.strictObject({
            facetId: z.string().regex(ID_PATTERN),
            type: z.literal('regular'),
            value: z.string().min(1),
          }),
        }),
      })
      .optional(),
  });
  const finalContracts = z.discriminatedUnion('component', [
    SessionShellSchema,
    PaginationSchema,
    BreadboxSchema,
  ]) as unknown as ContractsSchema;
  const config: SessionConfig = {...baseConfig, contracts: finalContracts};

  const SURFACE_ID = 'ui-commerce-water-sports-1';
  const facets = [
    {facetId: 'ec_brand', displayName: 'Brand', values: [{value: 'Nike', state: 'selected'}]},
  ];
  const pagination = {page: 0, pageSize: 24, totalEntries: 100, totalPages: 5};
  const components = (binding: (path: string) => Record<string, string>) => [
    {id: 'root', component: 'CommerceSearch', children: ['breadbox_2', 'pagination_2']},
    {id: 'breadbox_2', component: 'Breadbox', facets: binding('/state/breadbox_2/facets')},
    {id: 'pagination_2', component: 'Pagination', page: binding('/state/pagination_2/page')},
  ];
  const snapshot = (messageId: string, messages: unknown[]) => ({
    type: 'ACTIVITY_SNAPSHOT',
    messageId,
    activityType: 'a2ui-surface',
    content: {messages},
  });

  beforeEach(() => {
    callMock.mockReset();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  async function seed(session: ReturnType<typeof createSession>) {
    const stream = queueStream();
    const turn = session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'water sports'}});
    await stream.opened;
    stream.emit(
      snapshot('search', [
        {
          version: '1.0',
          createSurface: {
            surfaceId: SURFACE_ID,
            catalogId: 'catalog',
            components: components((path) => ({'@path': path})),
          },
        },
        {
          version: '1.0',
          updateDataModel: {surfaceId: SURFACE_ID, path: '/state/breadbox_2', value: {facets}},
        },
        {
          version: '1.0',
          updateDataModel: {surfaceId: SURFACE_ID, path: '/state/pagination_2', value: pagination},
        },
      ])
    );
    stream.emit({type: 'RUN_FINISHED'});
    stream.close();
    await turn;
  }

  it('carries the stream unchanged, with @path bindings and the snake_case ids', async () => {
    const session = createSession(config);
    await seed(session);

    expect(session.a2uiMessages).toEqual([
      {
        version: '1.0',
        createSurface: {
          surfaceId: SURFACE_ID,
          catalogId: 'catalog',
          components: components((path) => ({'@path': path})),
        },
      },
      {
        version: '1.0',
        updateDataModel: {surfaceId: SURFACE_ID, path: '/state/breadbox_2', value: {facets}},
      },
      {
        version: '1.0',
        updateDataModel: {surfaceId: SURFACE_ID, path: '/state/pagination_2', value: pagination},
      },
    ]);
  });

  it('keeps the state of snake_case nodes by their ids', async () => {
    const session = createSession(config);
    await seed(session);

    expect(session.state).toEqual({
      [SURFACE_ID]: {state: {breadbox_2: {facets}, pagination_2: pagination}},
    });
  });

  it('sends an action from a snake_case node with a snake_case facet id', async () => {
    const session = createSession(config);
    await seed(session);

    const stream = queueStream();
    const action = session.dispatchAction({
      name: 'deselect',
      surfaceId: SURFACE_ID,
      sourceComponentId: 'breadbox_2',
      context: {facetId: 'ec_brand', type: 'regular', value: 'Nike'},
    });
    await stream.opened;
    stream.emit({type: 'RUN_FINISHED'});
    stream.close();
    await action;

    expect(callMock).toHaveBeenCalledTimes(2);
    expect(callMock.mock.calls[1][0]).toMatchObject({
      action: {
        name: 'deselect',
        surfaceId: SURFACE_ID,
        sourceComponentId: 'breadbox_2',
        context: {facetId: 'ec_brand', type: 'regular', value: 'Nike'},
      },
    });
    expect(session.actionError).toBeUndefined();
  });

  it('withholds an action whose facet id matches no id pattern', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const session = createSession(config);
    await seed(session);

    await session.dispatchAction({
      name: 'deselect',
      surfaceId: SURFACE_ID,
      sourceComponentId: 'breadbox_2',
      context: {facetId: 'EC Brand', type: 'regular', value: 'Nike'},
    });

    expect(callMock).toHaveBeenCalledTimes(1);
    expect(session.request).toBeUndefined();
    expect(session.actionError).toBeUndefined();
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('Invalid payload for action "deselect"')
    );
    warn.mockRestore();
  });

  it('replaces a live surface re-created by a later final 1.0 run', async () => {
    const session = createSession(config);
    await seed(session);

    const stream = queueStream();
    const turn = session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'again'}});
    await stream.opened;
    stream.emit(
      snapshot('again', [
        {
          version: '1.0',
          createSurface: {
            surfaceId: SURFACE_ID,
            catalogId: 'catalog',
            components: components((path) => ({'@path': path})),
          },
        },
        {
          version: '1.0',
          updateDataModel: {surfaceId: SURFACE_ID, path: '/state/breadbox_2', value: null},
        },
      ])
    );
    stream.emit({type: 'RUN_FINISHED'});
    stream.close();
    await turn;

    expect(session.a2uiMessages.slice(3)).toEqual([
      {version: '1.0', deleteSurface: {surfaceId: SURFACE_ID}},
      {
        version: '1.0',
        createSurface: {
          surfaceId: SURFACE_ID,
          catalogId: 'catalog',
          components: components((path) => ({'@path': path})),
        },
      },
      {
        version: '1.0',
        updateDataModel: {surfaceId: SURFACE_ID, path: '/state/breadbox_2', value: null},
      },
    ]);
  });

  async function answerWith(session: ReturnType<typeof createSession>, messages: unknown[]) {
    const stream = queueStream();
    const turn = session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'more'}});
    await stream.opened;
    stream.emit(snapshot('more', messages));
    stream.emit({type: 'RUN_FINISHED'});
    stream.close();
    await turn;
  }

  it('deletes the key of an updateDataModel with a null value from the state', async () => {
    const session = createSession(config);
    await seed(session);
    const {pagination_2: pagination} = (
      session.state[SURFACE_ID] as {state: Record<string, unknown>}
    ).state;

    await answerWith(session, [
      {
        version: '1.0',
        updateDataModel: {surfaceId: SURFACE_ID, path: '/state/breadbox_2/facets', value: null},
      },
    ]);

    expect(session.state).toEqual({
      [SURFACE_ID]: {state: {breadbox_2: {}, pagination_2: pagination}},
    });
    expect(session.a2uiMessages.slice(3)).toEqual([
      {
        version: '1.0',
        updateDataModel: {surfaceId: SURFACE_ID, path: '/state/breadbox_2/facets', value: null},
      },
    ]);
  });

  // An inherited key, such as `toString`, is no declared field either: it must not fail the turn.
  it.each(['bogus', 'toString', 'constructor', '__proto__'])(
    'drops a write to the undeclared field %s from the state and keeps the valid write beside it',
    async (key) => {
      const session = createSession(config);
      await seed(session);
      await answerWith(session, [
        {
          version: '1.0',
          updateDataModel: {surfaceId: SURFACE_ID, path: '/state/pagination_2/page', value: 3},
        },
        {
          version: '1.0',
          updateDataModel: {surfaceId: SURFACE_ID, path: `/state/pagination_2/${key}`, value: 1},
        },
      ]);

      expect(session.turns.at(-1)?.status).toBe('complete');
      expect(session.state).toEqual({
        [SURFACE_ID]: {state: {breadbox_2: {facets}, pagination_2: {...pagination, page: 3}}},
      });
    }
  );

  it('drops an updateDataModel without a value, which A2-UI 1.0 requires', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const session = createSession(config);
    await seed(session);
    const state = session.state;
    const messageCount = session.a2uiMessages.length;

    await answerWith(session, [
      {version: '1.0', updateDataModel: {surfaceId: SURFACE_ID, path: '/state/pagination_2'}},
    ]);

    expect(session.state).toEqual(state);
    expect(session.a2uiMessages).toHaveLength(messageCount);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('has no value'));
    warn.mockRestore();
  });

  it.each(['/state/pagination_2//page', '/state/pagination_2/'])(
    'drops an updateDataModel whose path %s has an empty token',
    async (path) => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const session = createSession(config);
      await seed(session);
      const state = session.state;
      const messageCount = session.a2uiMessages.length;

      await answerWith(session, [
        {version: '1.0', updateDataModel: {surfaceId: SURFACE_ID, path, value: null}},
      ]);

      expect(session.state).toEqual(state);
      expect(session.a2uiMessages).toHaveLength(messageCount);
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('has an empty token'));
      warn.mockRestore();
    }
  );

  it("starts the state from a createSurface's inline dataModel, leaving out what fails", async () => {
    const stream = queueStream();
    const session = createSession(config);
    const turn = session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'water sports'}});
    await stream.opened;
    const createSurface = {
      version: '1.0',
      createSurface: {
        surfaceId: SURFACE_ID,
        catalogId: 'catalog',
        components: components((path) => ({'@path': path})),
        dataModel: {state: {breadbox_2: {facets}, pagination_2: {page: -1}}},
      },
    };
    stream.emit(snapshot('search', [createSurface]));
    stream.emit({type: 'RUN_FINISHED'});
    stream.close();
    await turn;

    expect(session.state).toEqual({[SURFACE_ID]: {state: {breadbox_2: {facets}}}});
    expect(session.a2uiMessages).toEqual([createSurface]);
  });

  it('replaces the whole data model of an updateDataModel without a path or at "/"', async () => {
    const model = {state: {pagination_2: {...pagination, page: 1}}};
    for (const path of [undefined, '/']) {
      const session = createSession(config);
      await seed(session);
      const replacement = {
        version: '1.0',
        updateDataModel: {surfaceId: SURFACE_ID, path, value: model},
      };

      await answerWith(session, [replacement]);

      expect(session.state).toEqual({[SURFACE_ID]: model});
      expect(session.a2uiMessages.at(-1)).toEqual(replacement);
    }
  });

  it('applies a model replacement that also clears the loading flag', async () => {
    const stream = queueStream();
    const session = createSession(config);
    const turn = session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'go'}});
    await stream.opened;
    const createSurface = {
      version: '1.0',
      createSurface: {
        surfaceId: SURFACE_ID,
        catalogId: 'catalog',
        components: components((path) => ({'@path': path})),
        dataModel: {isLoading: true},
      },
    };
    const replacement = {
      version: '1.0',
      updateDataModel: {
        surfaceId: SURFACE_ID,
        path: '/',
        value: {isLoading: false, state: {pagination_2: pagination}},
      },
    };
    stream.emit(snapshot('s0', [createSurface]));
    stream.emit(snapshot('s1', [replacement]));
    stream.emit({type: 'RUN_FINISHED'});
    stream.close();
    await turn;

    expect(session.state).toEqual({[SURFACE_ID]: {state: {pagination_2: pagination}}});
    expect(session.surfaces).toEqual([
      expect.objectContaining({surfaceId: SURFACE_ID, isLoading: false}),
    ]);
  });

  it('applies a model replacement whether a later updateComponents shares its snapshot or not', async () => {
    const createSurface = {
      version: '1.0',
      createSurface: {
        surfaceId: SURFACE_ID,
        catalogId: 'catalog',
        components: components((path) => ({'@path': path})),
      },
    };
    const replacement = {
      version: '1.0',
      updateDataModel: {surfaceId: SURFACE_ID, value: {state: {pagination_2: pagination}}},
    };
    // Re-types pagination_2 as a Breadbox, whose contract rejects a pagination state.
    const retype = {
      version: '1.0',
      updateComponents: {
        surfaceId: SURFACE_ID,
        components: [{id: 'pagination_2', component: 'Breadbox'}],
      },
    };

    async function stateAfter(...snapshots: unknown[][]) {
      const stream = queueStream();
      const session = createSession(config);
      const turn = session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'go'}});
      await stream.opened;
      snapshots.forEach((messages, index) => stream.emit(snapshot(`s${index}`, messages)));
      stream.emit({type: 'RUN_FINISHED'});
      stream.close();
      await turn;
      return session.state;
    }

    const batched = await stateAfter([createSurface, replacement, retype]);
    const split = await stateAfter([createSurface], [replacement], [retype]);

    expect(batched).toEqual({[SURFACE_ID]: {state: {pagination_2: pagination}}});
    expect(batched).toEqual(split);
  });

  it('empties the data model of an updateDataModel deleting the whole of it', async () => {
    const session = createSession(config);
    await seed(session);

    await answerWith(session, [
      {version: '1.0', updateDataModel: {surfaceId: SURFACE_ID, value: null}},
    ]);

    expect(session.state).toEqual({[SURFACE_ID]: {}});
  });

  it('drops the whole of a model replacement that is invalid in any part', async () => {
    const session = createSession(config);
    await seed(session);
    const valid = {state: {pagination_2: pagination}};

    await answerWith(session, [
      {version: '1.0', updateDataModel: {surfaceId: SURFACE_ID, value: valid}},
      {
        version: '1.0',
        updateDataModel: {
          surfaceId: SURFACE_ID,
          value: {state: {breadbox_2: {facets}, pagination_2: {page: -1}}},
        },
      },
    ]);

    expect(session.state).toEqual({[SURFACE_ID]: valid});
  });

  it('leaves the state as is when a deletion names no stored key', async () => {
    const session = createSession(config);
    await seed(session);
    const state = session.state;

    await answerWith(session, [
      {
        version: '1.0',
        updateDataModel: {surfaceId: SURFACE_ID, path: '/state/breadbox_2/facets', value: null},
      },
      {
        version: '1.0',
        updateDataModel: {surfaceId: SURFACE_ID, path: '/state/breadbox_2/facets', value: null},
      },
    ]);

    expect(session.state[SURFACE_ID]).toEqual({
      state: {
        breadbox_2: {},
        pagination_2: (state[SURFACE_ID] as {state: {pagination_2: unknown}}).state.pagination_2,
      },
    });
  });

  it('keeps the surfaces of a snapshot when a later one with its id has only rejected messages', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const session = createSession(baseConfig);
    const stream = queueStream();
    const turn = session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'go'}});
    await stream.opened;

    stream.emit(PAGINATION_SURFACE);
    stream.emit({
      ...PAGINATION_SURFACE,
      content: {
        messages: [{version: 'v1.0', deleteSurface: {surfaceId: 'commerce-search-surface'}}],
      },
    });
    stream.emit({type: 'RUN_FINISHED'});
    stream.close();
    await turn;

    expect(session.surfaces.map((surface) => surface.surfaceId)).toEqual([
      'commerce-search-surface',
    ]);
    expect(session.a2uiMessages).toEqual(PAGINATION_SURFACE.content.messages);
    warn.mockRestore();
  });

  it('still records what a snapshot with only rejected messages announces', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const session = createSession(baseConfig);
    const stream = queueStream();
    const turn = session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'go'}});
    await stream.opened;

    stream.emit({
      type: 'RUN_STARTED',
      threadId: 'gateway-session',
      runId: 'gateway-run',
      conversationSessionId: 'gateway-session',
      conversationToken: 'gateway-token',
    });
    stream.emit(PAGINATION_SURFACE);
    stream.emit({
      type: 'ACTIVITY_SNAPSHOT',
      messageId: 'announcement',
      activityType: 'a2ui-surface',
      content: {
        messages: [{version: 'v1.0', deleteSurface: {surfaceId: 'commerce-search-surface'}}],
      },
      metadata: {concurrentActions: {'commerce-search-surface': {selectPage: {}}}},
    });
    stream.emit({type: 'RUN_FINISHED'});
    stream.close();
    await turn;

    expect(session.isConcurrent({surfaceId: 'commerce-search-surface', name: 'selectPage'})).toBe(
      true
    );
    warn.mockRestore();
  });

  it('folds no message of another version, so the surfaces, state and stream agree', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const session = createSession(config);
    await seed(session);
    const surfaces = session.surfaces;
    const state = session.state;

    await answerWith(session, [
      {version: 'v0.9', deleteSurface: {surfaceId: SURFACE_ID}},
      {
        version: 'v1.0',
        updateDataModel: {surfaceId: SURFACE_ID, path: '/state/pagination_2', value: null},
      },
    ]);

    expect(session.surfaces.map(({surfaceId}) => surfaceId)).toEqual(
      surfaces.map(({surfaceId}) => surfaceId)
    );
    expect(session.state).toEqual(state);
    expect(session.a2uiMessages).toHaveLength(3);
    expect(JSON.stringify(session.turns.at(-1)?.response.activities)).not.toContain('v0.9');
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('not "1.0"'));
    warn.mockRestore();
  });
});

/**
 * Edges of the request lifecycle the laws in `create-session.laws.property.test.ts` don't draw:
 * configuration and context errors, dev warnings, and the endpoint's rarer answers.
 */
describe('createSession request edges', () => {
  const SESSION_ID = '6f1c2a5e-8d4b-4f0a-9c3e-2b7d5a1e9f40';
  let warn: MockInstance<typeof console.warn>;

  beforeEach(() => {
    callMock.mockReset();
    warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  /** Completes a first turn carrying the Pagination surface, so `selectPage` resolves. */
  async function sessionWithPagination(config: SessionConfig = baseConfig) {
    const session = createSession(config);
    const stream = queueStream();
    const turn = session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'go'}});
    await stream.opened;
    stream.emit(PAGINATION_SURFACE);
    stream.emit({type: 'RUN_FINISHED'});
    stream.close();
    await turn;
    return session;
  }

  function warnings(): unknown[] {
    return warn.mock.calls.map(([message]) => message);
  }

  describe('configuration errors name what is missing', () => {
    it('names createSession for its own fields', () => {
      expect(() => createSession({...baseConfig, trackingId: ' '})).toThrow(
        'createSession requires a non-blank trackingId.'
      );
    });

    it('names the session for its catalog', () => {
      expect(() => createSession({...baseConfig, catalogId: ''})).toThrow(
        'A session requires a non-blank catalogId.'
      );
    });

    it('fails the turn with the navigator context it could not read', async () => {
      const session = createSession({
        ...baseConfig,
        navigatorContextProvider: () => ({...navigatorContext, currency: ' '}),
      });

      await session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'go'}});

      expect(callMock).not.toHaveBeenCalled();
      expect(session.turns[0]).toMatchObject({
        status: 'error',
        error: 'The navigator context requires a non-blank currency.',
      });
    });
  });

  describe('what a turn reports when its context provider throws', () => {
    it.each([
      ['an error with a message', new Error('No context'), 'No context'],
      [
        'an error with a blank message',
        new Error('  '),
        'An unexpected error occurred while reading the conversation stream.',
      ],
      ['a string', 'No context today', 'No context today'],
      [
        'a blank string',
        '  ',
        'An unexpected error occurred while reading the conversation stream.',
      ],
      ['anything else', 42, 'An unexpected error occurred while reading the conversation stream.'],
    ])('reports %s', async (_, thrown, error) => {
      const session = createSession({
        ...baseConfig,
        navigatorContextProvider: () => {
          throw thrown;
        },
      });

      await session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'go'}});

      expect(session.turns[0]).toMatchObject({status: 'error', reason: 'failed', error});
    });
  });

  it('sends no consent and no client id when the navigator context has no client id', async () => {
    const {clientId: _, ...anonymous} = navigatorContext;
    const session = createSession({
      ...baseConfig,
      navigatorContextProvider: () => anonymous as NavigatorContext,
    });
    const stream = queueStream();
    const turn = session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'go'}});
    await stream.opened;

    const request = callMock.mock.calls[0][0] as {context: {capture: boolean}};
    expect(request).not.toHaveProperty('clientId');
    expect(request.context.capture).toBe(false);
    stream.emit({type: 'RUN_FINISHED'});
    stream.close();
    await turn;
  });

  it('calls the endpoint with the organization, access token and endpoint of the session', async () => {
    const session = createSession({...baseConfig, endpoint: 'https://example.com/converse'});
    const stream = queueStream();
    const turn = session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'go'}});
    await stream.opened;

    expect(callMock.mock.calls[0][1]).toEqual({
      organizationId: 'org-1',
      accessToken: 'token-1',
      endpoint: 'https://example.com/converse',
    });
    stream.emit({type: 'RUN_FINISHED'});
    stream.close();
    await turn;
  });

  it('sends an empty message for a submitPrompt without a prompt, and again when it is retried', async () => {
    const session = createSession(baseConfig);
    callMock.mockResolvedValueOnce({success: false, error: 'Rejected'});
    await session.dispatchAction({name: 'submitPrompt', payload: {}} as never);

    const stream = queueStream();
    session.retry(session.turns[0].id);
    await stream.opened;

    expect(callMock.mock.calls.map(([request]) => (request as {message: unknown}).message)).toEqual(
      ['', '']
    );
    stream.emit({type: 'RUN_FINISHED'});
    stream.close();
    await flush();
  });

  describe('how a message is told apart', () => {
    it('reads a renderer action named submitPrompt as a component action, not a prompt', async () => {
      const session = createSession(baseConfig);

      await session.dispatchAction({
        name: 'submitPrompt',
        surfaceId: 'nowhere',
        sourceComponentId: 'search-box',
        context: {},
      });

      expect(callMock).not.toHaveBeenCalled();
      expect(session.turns).toEqual([]);
      expect(warnings()).toEqual([
        '[converse] dispatchAction: node "search-box" on surface "nowhere" resolves to no component; nothing sent.',
      ]);
    });

    it('reads a renderer action that also carries an event as a component action', async () => {
      const session = createSession(baseConfig);

      await session.dispatchAction({
        name: 'selectPage',
        surfaceId: 'nowhere',
        sourceComponentId: 'pagination_1',
        context: {page: 1},
        event: {name: 'selectPage'},
      } as never);

      expect(warnings()).toEqual([
        '[converse] dispatchAction: node "pagination_1" on surface "nowhere" resolves to no component; nothing sent.',
      ]);
    });

    it('tells a wrapped action from one that lacks its source component', async () => {
      const session = createSession(baseConfig);

      await session.dispatchAction({name: 'selectPage', surfaceId: 's', context: {}} as never);
      await session.dispatchAction({userAction: {name: 'selectPage'}} as never);

      expect(warnings()).toEqual([
        '[converse] dispatchAction: action has no sourceComponentId; nothing sent.',
        '[converse] dispatchAction: the action is wrapped (`userAction` or `action`); pass the renderer-to-agent `action` object itself. Nothing sent.',
      ]);
    });

    it('refuses a page action whose event is not an object, even one with a name', async () => {
      const session = createSession(baseConfig);
      function openCart() {}

      await session.dispatchAction({event: openCart} as never);

      expect(callMock).not.toHaveBeenCalled();
      expect(warnings()).toEqual([
        '[converse] dispatchAction: a page action needs an `event` with a `name`; nothing sent.',
      ]);
    });
  });

  describe('a dispatch never rejects: what throws becomes a dev warning', () => {
    function throwingListener(session: ReturnType<typeof createSession>, onCall: number) {
      let calls = 0;
      session.subscribe(() => {
        calls += 1;
        if (calls === onCall) {
          throw new Error('Listener failed');
        }
      });
    }

    it('warns when a prompt cannot start', async () => {
      const session = createSession(baseConfig);
      throwingListener(session, 1);

      await expect(
        session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'go'}})
      ).resolves.toBeUndefined();

      expect(warnings()).toEqual([
        '[converse] dispatchAction: submitPrompt withheld: Listener failed',
      ]);
    });

    it('warns when a request fails once started, and clears it', async () => {
      const session = createSession(baseConfig);
      queueStream();
      // The request's own notification, then the turn it opens.
      throwingListener(session, 2);

      await session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'go'}});

      expect(warnings()).toEqual(['[converse] dispatchAction: request failed: Listener failed']);
      expect(session.request).toBeUndefined();
    });

    it('warns when a component action cannot start', async () => {
      const session = await sessionWithPagination();
      throwingListener(session, 1);

      await session.dispatchAction(selectPageMessage(2));

      expect(warnings()).toEqual(['[converse] dispatchAction: action withheld: Listener failed']);
    });

    it('warns when the contracts throw while they check a page action', async () => {
      const throwingContracts = z.discriminatedUnion('component', [
        z.strictObject({
          component: z.literal('SessionShell'),
          actions: z
            .strictObject({
              openCart: z.strictObject({
                payload: z.strictObject({}).refine(() => {
                  throw new Error('Contract failed');
                }),
              }),
            })
            .optional(),
        }),
      ]) as unknown as ContractsSchema;
      const session = createSession({...baseConfig, contracts: throwingContracts});

      await session.dispatchAction({event: {name: 'openCart', context: {}}} as never);

      expect(callMock).not.toHaveBeenCalled();
      expect(warnings()).toEqual([
        '[converse] dispatchAction: page action withheld: Contract failed',
      ]);
    });
  });

  it('notifies once per event that carries no session keys', async () => {
    const session = createSession(baseConfig);
    const stream = queueStream();
    const turn = session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'go'}});
    await stream.opened;
    await flush();
    let notifications = 0;
    session.subscribe(() => notifications++);

    stream.emit({type: 'RUN_STARTED'});
    await flush();

    expect(notifications).toBe(1);
    stream.emit({type: 'RUN_FINISHED'});
    stream.close();
    await turn;
  });

  it('notifies a request start once when there is no action error to clear', async () => {
    const session = createSession(baseConfig);
    let notifications = 0;
    session.subscribe(() => notifications++);
    const stream = queueStream();
    const turn = session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'go'}});
    await stream.opened;

    // The request, then the turn it opens.
    expect(notifications).toBe(2);
    stream.emit({type: 'RUN_FINISHED'});
    stream.close();
    await turn;
  });

  describe('an abort the session did not ask for', () => {
    it('reads a stream that ends with an AbortError as cancelled', async () => {
      const session = createSession(baseConfig);
      const stream = queueStream();
      const turn = session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'go'}});
      await stream.opened;

      stream.error(new DOMException('The operation was aborted.', 'AbortError'));
      await turn;

      expect(session.turns[0]).toMatchObject({status: 'error', reason: 'cancelled'});
    });

    it('reads a call that rejects with an AbortError as cancelled', async () => {
      const session = createSession(baseConfig);
      callMock.mockRejectedValueOnce(new DOMException('The operation was aborted.', 'AbortError'));

      await session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'go'}});

      expect(session.turns[0]).toMatchObject({status: 'error', reason: 'cancelled'});
    });
  });

  it('leaves a refused prompt failed when a listener cancels once the refusal is known', async () => {
    const session = createSession(baseConfig);
    callMock.mockResolvedValueOnce({success: false, error: 'Rejected'});
    const reasons: unknown[] = [];
    session.subscribe(() => {
      const turn = session.turns[0];
      if (turn?.status === 'error') {
        reasons.push(turn.reason);
        session.cancel();
      }
    });

    await session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'go'}});

    expect(reasons.every((reason) => reason === 'failed')).toBe(true);
    expect(session.turns[0]).toMatchObject({status: 'error', reason: 'failed', error: 'Rejected'});
  });

  describe('what an action records', () => {
    const chipContracts = z.discriminatedUnion('component', [
      SessionShellSchema,
      z.strictObject({
        component: z.literal('Chip'),
        actions: z
          .strictObject({pick: z.strictObject({payload: z.strictObject({}).optional()})})
          .optional(),
      }),
    ]) as unknown as ContractsSchema;

    const chipSurface = (metadata?: Record<string, unknown>) => ({
      type: 'ACTIVITY_SNAPSHOT',
      messageId: 'chips',
      activityType: 'a2ui-surface',
      ...(metadata && {metadata}),
      content: {
        messages: [
          {
            version: '1.0',
            createSurface: {surfaceId: 'chips', components: [{id: 'root', component: 'Chip'}]},
          },
        ],
      },
    });

    const pick = {name: 'pick', surfaceId: 'chips', sourceComponentId: 'root'};

    it('keeps no context on the turn an action without one opens', async () => {
      const session = createSession({...baseConfig, contracts: chipContracts});
      const seed = queueStream();
      const seedTurn = session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'go'}});
      await seed.opened;
      seed.emit(chipSurface({turnOpeningActions: {chips: ['pick']}}));
      seed.emit({type: 'RUN_FINISHED'});
      seed.close();
      await seedTurn;

      const stream = queueStream();
      const action = session.dispatchAction(pick as never);
      await stream.opened;

      expect(session.turns[1].input.action).toStrictEqual({component: 'Chip', ...pick});
      stream.emit({type: 'RUN_FINISHED'});
      stream.close();
      await action;
    });

    it('names no turn for an action recorded with the initialization', async () => {
      const session = createSession({...baseConfig, contracts: chipContracts, initialize: true});
      const init = queueStream();
      await init.opened;
      init.emit(chipSurface());
      init.emit({type: 'RUN_FINISHED'});
      init.close();
      await flush();

      const stream = queueStream();
      const action = session.dispatchAction(pick as never);
      await stream.opened;

      expect(session.request).toStrictEqual({kind: 'action', component: 'Chip', ...pick});
      stream.emit({type: 'RUN_FINISHED'});
      stream.close();
      await action;
    });

    it('sends a concurrent action that opens no turn without a warning', async () => {
      const session = createSession({...baseConfig, contracts: chipContracts});
      const seed = queueStream();
      const seedTurn = session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'go'}});
      await seed.opened;
      seed.emit({type: 'RUN_STARTED', conversationSessionId: SESSION_ID, conversationToken: 'tk'});
      seed.emit(chipSurface({concurrentActions: {chips: {pick: {}}}}));
      seed.emit({type: 'RUN_FINISHED'});
      seed.close();
      await seedTurn;

      const stream = queueStream();
      const action = session.dispatchAction(pick as never);
      await stream.opened;

      expect(session.concurrentRequests).toHaveLength(1);
      expect(warnings()).toEqual([]);
      stream.emit({type: 'RUN_FINISHED'});
      stream.close();
      await action;
    });
  });

  describe('initialize', () => {
    const initConfig: SessionConfig = {...baseConfig, initialize: true};

    it('opens the session without a warning', async () => {
      const session = createSession(initConfig);
      const init = queueStream();
      await init.opened;
      init.emit({type: 'RUN_FINISHED'});
      init.close();
      await flush();

      expect(session.initialization?.status).toBe('complete');
      expect(warnings()).toEqual([]);
    });

    it('is not sent, and nothing is withheld, when a prompt starts in the same task', async () => {
      const session = createSession(initConfig);
      const stream = queueStream();
      const turn = session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'go'}});
      await stream.opened;
      await flush();

      expect(callMock).toHaveBeenCalledTimes(1);
      expect(session.initialization).toBeUndefined();
      expect(warnings()).toEqual([]);
      stream.emit({type: 'RUN_FINISHED'});
      stream.close();
      await turn;
    });

    it('keeps the turns when a retried initialize brings the session its first keys', async () => {
      const session = createSession(initConfig);
      callMock.mockResolvedValueOnce({success: false, error: 'Rejected'});
      await flush();
      await flush();
      expect(session.initialization?.status).toBe('error');
      const prompt = queueStream();
      const turn = session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'go'}});
      await prompt.opened;
      prompt.emit({type: 'RUN_FINISHED'});
      prompt.close();
      await turn;

      const init = queueStream();
      session.retryInitialization();
      await init.opened;
      init.emit({type: 'RUN_STARTED', conversationSessionId: SESSION_ID, conversationToken: 'tk'});
      init.emit({type: 'RUN_FINISHED'});
      init.close();
      await flush();

      expect(session.sessionId).toBe(SESSION_ID);
      expect(session.turns).toHaveLength(1);
    });

    describe('retried after a transient failure', () => {
      beforeEach(() => {
        vi.useFakeTimers({toFake: ['setTimeout', 'clearTimeout', 'Date']});
        vi.spyOn(Math, 'random').mockReturnValue(0.5);
      });

      it('drops an unconfirmed id before it retries, and still opens the session', async () => {
        const session = createSession({...initConfig, sessionId: SESSION_ID});
        callMock.mockResolvedValueOnce({
          success: false,
          error: 'Bad gateway',
          status: 502,
          transient: {},
        } as never);
        const init = queueStream();
        await vi.advanceTimersByTimeAsync(0);
        expect(session.sessionId).toBeUndefined();
        await vi.advanceTimersByTimeAsync(1_000);
        await init.opened;
        init.emit({type: 'RUN_FINISHED'});
        init.close();
        await vi.advanceTimersByTimeAsync(0);

        expect(callMock).toHaveBeenCalledTimes(2);
        expect(callMock.mock.calls[1][0]).toMatchObject({conversationSessionId: undefined});
        expect(session.initialization?.status).toBe('complete');
      });

      it('changes nothing before it retries when there is no id to drop', async () => {
        const session = createSession(initConfig);
        callMock.mockResolvedValueOnce({
          success: false,
          error: 'Bad gateway',
          status: 502,
          transient: {},
        } as never);
        const init = queueStream();
        let notifications = 0;
        session.subscribe(() => notifications++);
        await vi.advanceTimersByTimeAsync(0);

        // The request and its initialization, and nothing as the first attempt fails.
        expect(callMock).toHaveBeenCalledTimes(1);
        expect(notifications).toBe(2);
        await vi.advanceTimersByTimeAsync(1_000);
        await init.opened;
        expect(callMock).toHaveBeenCalledTimes(2);
        init.emit({type: 'RUN_FINISHED'});
        init.close();
        await vi.advanceTimersByTimeAsync(0);
      });
    });
  });

  it('leaves an action recorded with the initialization as it was when cancelled', async () => {
    const session = createSession({...baseConfig, initialize: true});
    const init = queueStream();
    await init.opened;
    init.emit(PAGINATION_SURFACE);
    init.emit({type: 'RUN_FINISHED'});
    init.close();
    await flush();
    const initialization = session.initialization;

    queueAbortableCall();
    const action = session.dispatchAction(selectPageMessage(2));
    await flush();
    expect(() => session.cancel()).not.toThrow();
    await action;

    expect(session.initialization).toEqual(initialization);
    expect(session.request).toBeUndefined();
  });

  describe('a turn-opening action the endpoint keeps rejecting as concurrent', () => {
    const announcedSurface = {
      ...PAGINATION_SURFACE,
      metadata: {turnOpeningActions: {'commerce-search-surface': ['selectPage']}},
    };
    // 12 attempts in 30 s exhaust the conflict retries (see the 409 tests above).
    const exhaustingConflicts = 12;

    beforeEach(() => {
      vi.useFakeTimers({toFake: ['setTimeout', 'clearTimeout', 'Date']});
      vi.spyOn(Math, 'random').mockReturnValue(0.5);
    });

    it('fails the turn it opened and reports the conflict, then again when it is retried', async () => {
      const session = createSession(baseConfig);
      const seed = queueStream();
      const seedTurn = session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'go'}});
      await vi.advanceTimersByTimeAsync(0);
      await seed.opened;
      seed.emit(announcedSurface);
      seed.emit({type: 'RUN_FINISHED'});
      seed.close();
      await seedTurn;

      for (let attempt = 0; attempt < exhaustingConflicts; attempt += 1) {
        queueConflict();
      }
      const action = session.dispatchAction(selectPageMessage(2));
      await vi.advanceTimersByTimeAsync(30_000);
      await action;

      const opened = session.turns[1];
      expect(opened).toMatchObject({status: 'error', reason: 'failed', error: conflictError});
      expect(session.actionError).toEqual({message: conflictError, ...PAGE_ACTION});

      for (let attempt = 0; attempt < exhaustingConflicts; attempt += 1) {
        queueConflict();
      }
      session.retry(opened.id);
      await vi.advanceTimersByTimeAsync(0);
      expect(session.actionError).toBeUndefined();
      await vi.advanceTimersByTimeAsync(30_000);

      expect(session.turns[1]).toMatchObject({
        id: opened.id,
        status: 'error',
        error: conflictError,
      });
      expect(session.actionError).toEqual({message: conflictError, ...PAGE_ACTION});
    });

    it('fails the turn it opened even when a listener cancels as the conflict is reported', async () => {
      const session = createSession(baseConfig);
      const seed = queueStream();
      const seedTurn = session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'go'}});
      await vi.advanceTimersByTimeAsync(0);
      await seed.opened;
      seed.emit(announcedSurface);
      seed.emit({type: 'RUN_FINISHED'});
      seed.close();
      await seedTurn;
      const reasons = new Set<unknown>();
      session.subscribe(() => {
        if (session.actionError) {
          reasons.add(session.turns[1]?.reason);
          session.cancel();
        }
      });

      for (let attempt = 0; attempt < exhaustingConflicts; attempt += 1) {
        queueConflict();
      }
      const action = session.dispatchAction(selectPageMessage(2));
      await vi.advanceTimersByTimeAsync(30_000);
      await action;

      // The request was over once the endpoint refused it: the cancel finds nothing to stop.
      expect(reasons).not.toContain('cancelled');
      expect(session.turns[1]).toMatchObject({status: 'error', reason: 'failed'});
    });
  });
});

/**
 * What a run records of the stream, and the views the session derives from it: only surface
 * snapshots reach the state and the renderer, only messages of the renderer's protocol version
 * (ADR-023) are folded, and every view a listener reads is the current one.
 */
describe('createSession views of the stream', () => {
  const SESSION_ID = '6f1c2a5e-8d4b-4f0a-9c3e-2b7d5a1e9f40';
  const surfaceSnapshot = (
    messageId: string,
    messages: unknown,
    extra: Record<string, unknown> = {}
  ) => ({
    type: 'ACTIVITY_SNAPSHOT',
    messageId,
    activityType: 'a2ui-surface',
    content: {messages},
    ...extra,
  });
  const createSearch = {
    version: '1.0',
    createSurface: {
      surfaceId: 'commerce-search-surface',
      catalogId: 'catalog',
      components: [
        {id: 'root', component: 'CommerceSearch'},
        {id: 'pagination_1', component: 'Pagination'},
      ],
    },
  };
  const pagination = {page: 1, pageSize: 24, totalEntries: 100, totalPages: 5};
  const writePagination = {
    version: '1.0',
    updateDataModel: {
      surfaceId: 'commerce-search-surface',
      path: '/state/pagination_1',
      value: pagination,
    },
  };
  const oldVersion = {version: '0.9', createSurface: {surfaceId: 'old-surface', components: []}};

  let warn: MockInstance<typeof console.warn>;

  beforeEach(() => {
    callMock.mockReset();
    warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  /** Streams `events` as the answer to a prompt, then completes it. */
  async function prompt(
    session: ReturnType<typeof createSession>,
    ...events: Record<string, unknown>[]
  ) {
    const stream = queueStream();
    const turn = session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'go'}});
    await stream.opened;
    for (const event of events) {
      stream.emit(event);
    }
    stream.emit({type: 'RUN_FINISHED'});
    stream.close();
    await turn;
  }

  it('applies no state and feeds the renderer nothing from a snapshot of another activity', async () => {
    const session = createSession(baseConfig);
    await prompt(session, surfaceSnapshot('search', [createSearch]));
    const messages = session.a2uiMessages;

    await prompt(session, {
      type: 'ACTIVITY_SNAPSHOT',
      messageId: 'progress',
      activityType: 'progress',
      content: {messages: [writePagination, oldVersion]},
    });

    expect(session.state).toEqual({});
    expect(session.a2uiMessages).toEqual(messages);
    expect(session.turns[1].response.activities).toEqual([
      expect.objectContaining({
        kind: 'progress',
        payload: {messages: [writePagination, oldVersion]},
      }),
    ]);
  });

  it('records a surface snapshot without a list of messages as is', async () => {
    const session = createSession(baseConfig);

    await prompt(session, surfaceSnapshot('odd', 'not-a-list'));

    expect(session.turns[0]).toMatchObject({status: 'complete'});
    expect(session.turns[0].response.activities).toEqual([
      expect.objectContaining({id: 'odd', payload: {messages: 'not-a-list'}}),
    ]);
    expect(warn).not.toHaveBeenCalled();
  });

  it('folds the messages of the renderer protocol and drops the others from the same snapshot', async () => {
    const session = createSession(baseConfig);

    await prompt(session, surfaceSnapshot('mixed', [oldVersion, createSearch, writePagination]));

    expect(session.surfaces.map((surface) => surface.surfaceId)).toEqual([
      'commerce-search-surface',
    ]);
    expect(session.state).toEqual({
      'commerce-search-surface': {state: {pagination_1: pagination}},
    });
    expect(session.turns[0].response.activities[0].payload['messages']).toEqual([
      createSearch,
      writePagination,
    ]);
  });

  it('lets an empty snapshot replace the earlier one with its id', async () => {
    const session = createSession(baseConfig);

    await prompt(session, surfaceSnapshot('search', [createSearch]), surfaceSnapshot('search', []));

    expect(session.turns[0].response.activities[0].payload['messages']).toEqual([]);
    expect(session.surfaces).toEqual([]);
  });

  it.each<[string, Record<string, unknown>]>([
    ['no metadata', {}],
    ['empty metadata', {metadata: {}}],
  ])(
    'keeps the earlier snapshot when one with its id holds only messages of another version and %s',
    async (_, extra) => {
      const session = createSession(baseConfig);

      await prompt(
        session,
        surfaceSnapshot('search', [createSearch]),
        surfaceSnapshot('search', [oldVersion], extra)
      );

      expect(session.turns[0]).toMatchObject({status: 'complete'});
      expect(session.surfaces.map((surface) => surface.surfaceId)).toEqual([
        'commerce-search-surface',
      ]);
      expect(warn.mock.calls.flat().join('\n')).not.toMatch(/request failed/);
    }
  );

  it('shows the surfaces of a streaming initialization as they arrive', async () => {
    const session = createSession({...baseConfig, initialize: true});
    const init = queueStream();
    await init.opened;
    await flush();
    expect(session.surfaces).toEqual([]);

    init.emit(surfaceSnapshot('search', [createSearch]));
    await flush();

    expect(session.surfaces.map((surface) => surface.surfaceId)).toEqual([
      'commerce-search-surface',
    ]);
    expect(session.getSnapshot().surfaces).toBe(session.surfaces);
    init.emit({type: 'RUN_FINISHED'});
    init.close();
    await flush();
  });

  it('drops the state of a placeholder its turn left behind once that turn ends', async () => {
    const placeholder = {
      version: '1.0',
      createSurface: {
        surfaceId: 'carousel-placeholder',
        catalogId: 'catalog',
        components: [
          {id: 'root', component: 'CommerceSearch'},
          {id: 'placeholder_pagination', component: 'Pagination'},
        ],
        dataModel: {isLoading: true},
      },
    };
    const session = createSession(baseConfig);
    const stream = queueStream();
    const turn = session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'go'}});
    await stream.opened;
    stream.emit(surfaceSnapshot('search', [createSearch, writePagination]));
    stream.emit(
      surfaceSnapshot('placeholder', [
        placeholder,
        {
          version: '1.0',
          updateDataModel: {
            surfaceId: 'carousel-placeholder',
            path: '/state/placeholder_pagination',
            value: pagination,
          },
        },
      ])
    );
    await flush();
    const during = Object.keys(session.state);

    stream.emit({type: 'RUN_FINISHED'});
    stream.close();
    await turn;

    expect(during).toContain('carousel-placeholder');
    expect(Object.keys(session.state)).toEqual(['commerce-search-surface']);
  });

  describe('placeholders', () => {
    const placeholder = (surfaceId: string) => ({
      version: '1.0',
      createSurface: {
        surfaceId,
        catalogId: 'catalog',
        components: [{id: 'root', component: 'CommerceSearch'}],
        dataModel: {isLoading: true},
      },
    });

    it('never shows the placeholders a failed turn left behind as it is retried', async () => {
      const session = createSession(baseConfig);
      const stream = queueStream();
      const turn = session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'go'}});
      await stream.opened;
      stream.emit(surfaceSnapshot('placeholder', [placeholder('carousel-placeholder')]));
      stream.emit({type: 'RUN_ERROR', message: 'Agent failed'});
      stream.close();
      await turn;
      expect(session.surfaces).toEqual([]);
      const shown: string[][] = [];
      session.subscribe(() =>
        shown.push(session.getSnapshot().surfaces.map((surface) => surface.surfaceId))
      );

      const retried = queueStream();
      session.retry(session.turns[0].id);
      await retried.opened;

      expect(shown.flat()).toEqual([]);
      retried.emit({type: 'RUN_FINISHED'});
      retried.close();
      await flush();
    });

    it('shows the placeholder an action streams into a complete turn while that action streams', async () => {
      const session = createSession(baseConfig);
      await prompt(session, surfaceSnapshot('search', [createSearch]));

      const stream = queueStream();
      const action = session.dispatchAction({
        name: 'selectPage',
        surfaceId: 'commerce-search-surface',
        sourceComponentId: 'pagination_1',
        context: {page: 2},
      });
      await stream.opened;
      stream.emit(surfaceSnapshot('loading', [placeholder('page-placeholder')]));
      await flush();
      const during = session.surfaces.map((surface) => surface.surfaceId);
      stream.emit({type: 'RUN_FINISHED'});
      stream.close();
      await action;

      expect(during).toEqual(['commerce-search-surface', 'page-placeholder']);
      expect(session.surfaces.map((surface) => surface.surfaceId)).toEqual([
        'commerce-search-surface',
      ]);
    });
  });

  it('applies nothing from an event that is not a snapshot, whatever it carries', async () => {
    const session = createSession(baseConfig);

    await prompt(session, {
      type: 'ACTIVITY_DELTA',
      activityType: 'a2ui-surface',
      content: {messages: [createSearch]},
    });

    expect(session.surfaces).toEqual([]);
    expect(session.a2uiMessages).toEqual([]);
  });

  it('hands a listener the concurrent failures an action clears once it is no longer concurrent', async () => {
    const session = createSession(baseConfig);
    await prompt(
      session,
      {type: 'RUN_STARTED', conversationSessionId: SESSION_ID, conversationToken: 'tk'},
      surfaceSnapshot('search', [createSearch], {
        metadata: {concurrentActions: {'commerce-search-surface': {selectPage: {}}}},
      })
    );
    const selectPage = {
      name: 'selectPage',
      surfaceId: 'commerce-search-surface',
      sourceComponentId: 'pagination_1',
      context: {page: 2},
    };
    callMock.mockResolvedValueOnce({success: false, error: 'Rejected'});
    await session.dispatchAction(selectPage);
    expect(session.concurrentFailures).toHaveLength(1);
    await prompt(
      session,
      surfaceSnapshot('search', [createSearch], {
        metadata: {concurrentActions: {'commerce-search-surface': {}}},
      })
    );
    const stale: unknown[] = [];
    session.subscribe(() => {
      if (session.getSnapshot().concurrentFailures !== session.concurrentFailures) {
        stale.push(session.getSnapshot().concurrentFailures);
      }
    });

    const stream = queueStream();
    const action = session.dispatchAction(selectPage);
    await stream.opened;
    stream.emit({type: 'RUN_FINISHED'});
    stream.close();
    await action;

    expect(session.concurrentFailures).toEqual([]);
    expect(stale).toEqual([]);
  });

  it('hands every listener the snapshot of the session as it notifies', async () => {
    const session = createSession(baseConfig);
    const mismatches: string[] = [];
    session.subscribe(() => {
      const snapshot = session.getSnapshot();
      for (const key of [
        'turns',
        'initialization',
        'surfaces',
        'a2uiMessages',
        'state',
        'request',
        'actionError',
        'concurrentRequests',
        'concurrentFailures',
      ] as const) {
        if (snapshot[key] !== session[key]) {
          mismatches.push(key);
        }
      }
    });

    await prompt(session, surfaceSnapshot('search', [createSearch]));
    callMock.mockResolvedValueOnce({success: false, error: 'Rejected'});
    await session.dispatchAction({
      name: 'selectPage',
      surfaceId: 'commerce-search-surface',
      sourceComponentId: 'pagination_1',
      context: {page: 2},
    });

    expect(session.actionError).toMatchObject({message: 'Rejected'});
    expect(mismatches).toEqual([]);
  });
});
