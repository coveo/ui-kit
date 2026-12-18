import {afterEach, beforeEach, describe, expect, it, vi, type MockInstance} from 'vitest';

/**
 * Actions the producer announces as log-only (ADR-021): every dispatch is sent at once, whatever
 * request is in flight, with `keepalive`, is never aborted or superseded, and applies nothing from
 * its answer. A failure is only a development warning.
 *
 * The endpoint client is mocked: every call gets a stream the test feeds and closes, and is
 * recorded with its request and options.
 */

const callMock =
  vi.fn<
    (
      request: unknown,
      configuration: unknown,
      options?: {signal?: AbortSignal; keepalive?: boolean}
    ) => Promise<
      | {success: true; data: {stream: ReadableStream<Uint8Array>}}
      | {success: false; error: string; status?: number}
    >
  >();

vi.mock('@/src/internal/api/unified/unified-endpoint-client.js', () => ({
  createUnifiedEndpointClient: () => ({call: callMock}),
}));

import {z} from 'zod/v4';
import type {ContractsSchema} from './contracts.js';
import {createSession, type SessionConfig} from './create-session.js';
import {SERIALIZED_SESSION_VERSION, type SerializedSession} from './serialize.js';
import type {Activity} from './types.js';

const ProductListSchema = z.strictObject({
  component: z.literal('ProductList'),
  state: z.strictObject({products: z.array(z.string())}).optional(),
  actions: z
    .strictObject({
      productClick: z.strictObject({
        payload: z.strictObject({
          productId: z.string(),
          analyticsRef: z.string().optional(),
        }),
      }),
      selectProduct: z.strictObject({payload: z.strictObject({productId: z.string()})}),
    })
    .optional(),
});

const CommerceSearchSchema = z.strictObject({
  component: z.literal('CommerceSearch'),
  state: z.strictObject({}).optional(),
});

// Its page actions share the log-only actions' send path.
const SessionShellSchema = z.strictObject({
  component: z.literal('SessionShell'),
  actions: z
    .strictObject({productView: z.strictObject({payload: z.strictObject({productId: z.string()})})})
    .optional(),
});

const contracts = z.discriminatedUnion('component', [
  ProductListSchema,
  CommerceSearchSchema,
  SessionShellSchema,
]) as unknown as ContractsSchema;

const SHELL_ID = 'ui-shell';
const PRODUCTS_ID = 'products';
const CLICK = 'productClick';
const ANALYTICS_REF = 'djE.eyJ0dXJuSWQiOiJ0dXJuLTEiLCJwb3NpdGlvbiI6M30';

const LOG_ONLY = {concurrentActions: {[SHELL_ID]: {[CLICK]: {logOnly: true}}}};

function shellActivity(metadata?: Record<string, unknown>): Activity {
  return {
    id: 'shell-activity',
    kind: 'a2ui-surface',
    replace: true,
    payload: {
      messages: [
        {
          version: '1.0',
          createSurface: {
            surfaceId: SHELL_ID,
            catalogId: 'commerce',
            components: [
              {id: 'root', component: 'CommerceSearch'},
              {id: PRODUCTS_ID, component: 'ProductList'},
            ],
          },
        },
      ],
    },
    ...(metadata && {metadata}),
  };
}

function restoredShell({
  metadata = LOG_ONLY as Record<string, unknown>,
  sessionToken = 'gateway-token' as string | null,
} = {}): SerializedSession {
  return {
    version: SERIALIZED_SESSION_VERSION,
    catalogId: 'catalog-1',
    sessionId: 'gateway-session',
    ...(sessionToken && {sessionToken}),
    initialization: {activities: [shellActivity(metadata)], status: 'complete'},
    turns: [],
  };
}

const baseConfig: SessionConfig = {
  contracts,
  catalogId: 'catalog-1',
  organizationId: 'org-1',
  accessToken: 'token-1',
  agentConfigurationId: 'agent-configuration-1',
  trackingId: 'tracking-1',
  navigatorContextProvider: () => ({
    clientId: 'client-1',
    location: 'https://store.example.com/search',
    referrer: null,
    userAgent: null,
    language: 'en',
    country: 'US',
    currency: 'USD',
  }),
  initialize: false,
};

const encoder = new TextEncoder();

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

interface Call {
  request: {
    message: string | null;
    action: {name: string; context: unknown} | null;
    clientId?: string;
    context: Record<string, unknown>;
  };
  options?: {signal?: AbortSignal; keepalive?: boolean};
  emit(event: Record<string, unknown>): void;
  close(): void;
  error(reason: unknown): void;
}

let calls: Call[];

function answerEveryCallWithAStream(): void {
  callMock.mockImplementation(async (request, _configuration, options) => {
    let controller!: ReadableStreamDefaultController<Uint8Array>;
    const stream = new ReadableStream<Uint8Array>({
      start(c) {
        controller = c;
      },
    });
    calls.push({
      request: request as Call['request'],
      options,
      emit: (event) => controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`)),
      close: () => {
        try {
          controller.close();
        } catch {
          // Already cancelled.
        }
      },
      error: (reason) => controller.error(reason),
    });
    return {success: true, data: {stream}};
  });
}

function emptyRun(call: Call): void {
  call.emit({type: 'RUN_STARTED'});
  call.emit({type: 'RUN_FINISHED'});
  call.close();
}

function click(
  session: ReturnType<typeof createSession>,
  context: Record<string, unknown> = {productId: 'boot-1'},
  name = CLICK
) {
  return session.dispatchAction({
    name,
    surfaceId: SHELL_ID,
    sourceComponentId: PRODUCTS_ID,
    context,
  });
}

describe('log-only actions (ADR-021)', () => {
  let warn: MockInstance<typeof console.warn>;

  beforeEach(() => {
    calls = [];
    callMock.mockReset();
    answerEveryCallWithAStream();
    warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    warn.mockRestore();
  });

  function warned(fragment: string): boolean {
    return warn.mock.calls.some(([message]) => String(message).includes(fragment));
  }

  it('reaches fetch before dispatchAction returns, with keepalive and no abort signal', () => {
    const session = createSession({...baseConfig, sessionToRestore: restoredShell()});

    void click(session);

    expect(calls).toHaveLength(1);
    expect(calls[0].options).toEqual({keepalive: true});
    expect(calls[0].request.action).toMatchObject({name: CLICK, context: {productId: 'boot-1'}});
  });

  it.each([
    ['a log-only action', (session: ReturnType<typeof createSession>) => click(session)],
    [
      'a page action',
      (session: ReturnType<typeof createSession>) =>
        session.dispatchAction({
          event: {name: 'productView', context: {productId: 'boot-1'}},
        } as never),
    ],
  ])(
    'sends %s at once while the token renews, and once more with keepalive, never with a consent given meanwhile, when the endpoint refuses it',
    async (_, dispatch) => {
      let renew!: (token: string) => void;
      const renewAccessToken = vi.fn(() => new Promise<string>((resolve) => (renew = resolve)));
      let capture = false;
      const session = createSession({
        ...baseConfig,
        navigatorContextProvider: () => ({...baseConfig.navigatorContextProvider(), capture}),
        renewAccessToken,
        sessionToRestore: restoredShell(),
      });
      const refused = async () => ({success: false as const, error: 'Refused', status: 401});
      callMock.mockImplementationOnce(refused).mockImplementationOnce(refused);
      const prompt = session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'boots'}});
      await vi.waitFor(() => expect(renewAccessToken).toHaveBeenCalledTimes(1));

      const dispatched = dispatch(session);
      expect(callMock).toHaveBeenCalledTimes(2);
      capture = true;

      renew('token-2');
      await vi.waitFor(() => expect(calls).toHaveLength(2));
      calls.forEach(emptyRun);
      await Promise.all([prompt, dispatched]);

      const [[sent, sentWith, sentOptions], [resent, resentWith, resentOptions]] =
        callMock.mock.calls.filter(([request]) => (request as Call['request']).message === null);
      expect([sentWith, resentWith]).toMatchObject([
        {accessToken: 'token-1'},
        {accessToken: 'token-2'},
      ]);
      expect([sentOptions, resentOptions]).toEqual([{keepalive: true}, {keepalive: true}]);
      expect(sent).toMatchObject({context: {capture: false}});
      expect(resent).toEqual(sent);
      expect(renewAccessToken).toHaveBeenCalledTimes(1);
      expect(warned('failed')).toBe(false);
    }
  );

  it('is sent at once while a turn streams, and the turn is left as it is', async () => {
    const session = createSession({...baseConfig, sessionToRestore: restoredShell()});
    const prompt = session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'boots'}});
    await vi.waitFor(() => expect(calls).toHaveLength(1));
    const request = session.request;

    const clicked = click(session);

    expect(calls).toHaveLength(2);
    expect(calls[1].request.action?.name).toBe(CLICK);
    expect(session.request).toBe(request);
    emptyRun(calls[1]);
    await clicked;
    expect(session.request).toBe(request);
    expect(session.actionError).toBeUndefined();

    emptyRun(calls[0]);
    await prompt;
  });

  it('sends every dispatch, and neither a newer one, a prompt, cancel() nor a revoked announcement aborts it', async () => {
    const session = createSession({...baseConfig, sessionToRestore: restoredShell()});

    const first = click(session);
    const second = click(session);
    const prompt = session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'boots'}});
    await vi.waitFor(() => expect(calls).toHaveLength(3));
    // The prompt's turn revokes the announcement.
    calls[2].emit({
      type: 'ACTIVITY_SNAPSHOT',
      messageId: 'revoke',
      activityType: 'a2ui-surface',
      content: {messages: []},
      metadata: {concurrentActions: {[SHELL_ID]: {}}},
    });
    await vi.waitFor(() =>
      expect(session.isConcurrent({surfaceId: SHELL_ID, name: CLICK})).toBe(false)
    );
    session.cancel();
    await prompt;

    expect(calls.slice(0, 2).map((call) => call.options)).toEqual([
      {keepalive: true},
      {keepalive: true},
    ]);
    emptyRun(calls[0]);
    emptyRun(calls[1]);
    await Promise.all([first, second]);
    expect(warned('failed')).toBe(false);
  });

  it('sends every dispatch even when a cache policy is announced beside it', async () => {
    const session = createSession({
      ...baseConfig,
      sessionToRestore: restoredShell({
        metadata: {
          concurrentActions: {[SHELL_ID]: {[CLICK]: {logOnly: true, cache: {ttlMs: 60_000}}}},
        },
      }),
    });

    const first = click(session);
    emptyRun(calls[0]);
    await first;
    const second = click(session);
    emptyRun(calls[1]);
    await second;

    expect(calls).toHaveLength(2);
  });

  it('applies nothing from its answer and is listed in neither concurrentRequests nor concurrentFailures', async () => {
    const session = createSession({...baseConfig, sessionToRestore: restoredShell()});
    const changes: unknown[] = [];
    session.subscribe(() => changes.push(session.getSnapshot()));

    const clicked = click(session);
    calls[0].emit({
      type: 'ACTIVITY_SNAPSHOT',
      messageId: 'products',
      activityType: 'a2ui-surface',
      content: {
        messages: [
          {
            version: '1.0',
            updateDataModel: {
              surfaceId: SHELL_ID,
              path: `/state/${PRODUCTS_ID}`,
              value: {products: ['boot-1']},
            },
          },
        ],
      },
    });
    calls[0].emit({type: 'RUN_FINISHED'});
    calls[0].close();
    await clicked;

    expect(changes).toEqual([]);
    expect(session.state[SHELL_ID]).toBeUndefined();
    expect(session.concurrentRequests).toEqual([]);
    expect(session.concurrentFailures).toEqual([]);
  });

  it('reports a failure only as a development warning, and does not retry it', async () => {
    const session = createSession({...baseConfig, sessionToRestore: restoredShell()});

    const clicked = click(session);
    calls[0].emit({type: 'RUN_ERROR', message: 'Too many log actions', code: 'THROTTLED'});
    calls[0].close();
    await clicked;
    callMock.mockResolvedValueOnce({success: false, error: 'Network error'});
    await click(session);

    expect(warned(`${CLICK} failed: Too many log actions`)).toBe(true);
    expect(warned(`${CLICK} failed: Network error`)).toBe(true);
    expect(callMock).toHaveBeenCalledTimes(2);
    expect(session.actionError).toBeUndefined();
    expect(session.concurrentFailures).toEqual([]);
  });

  it('reports nothing when the stream errors after RUN_FINISHED', async () => {
    const session = createSession({...baseConfig, sessionToRestore: restoredShell()});

    const clicked = click(session);
    calls[0].emit({type: 'RUN_STARTED'});
    calls[0].emit({type: 'RUN_FINISHED'});
    // Erroring a stream drops what it has not delivered yet.
    await flush();
    calls[0].error(new Error('Connection reset'));
    await clicked;

    expect(warned('failed')).toBe(false);
  });

  it("keeps the gateway's message when the stream errors after RUN_ERROR", async () => {
    const session = createSession({...baseConfig, sessionToRestore: restoredShell()});

    const clicked = click(session);
    calls[0].emit({type: 'RUN_ERROR', message: 'Too many log actions'});
    await flush();
    calls[0].error(new Error('Connection reset'));
    await clicked;

    expect(warned(`${CLICK} failed: Too many log actions`)).toBe(true);
    expect(warned('Connection reset')).toBe(false);
  });

  it('is withheld before the session has its token, or when its payload is invalid', async () => {
    const tokenless = createSession({
      ...baseConfig,
      sessionToRestore: restoredShell({sessionToken: null}),
    });
    await click(tokenless);
    const session = createSession({...baseConfig, sessionToRestore: restoredShell()});
    await click(session, {productId: 1});

    expect(calls).toEqual([]);
  });

  it('sends analyticsRef back unchanged', () => {
    const session = createSession({...baseConfig, sessionToRestore: restoredShell()});

    void click(session, {productId: 'boot-1', analyticsRef: ANALYTICS_REF});

    expect(calls[0].request.action?.context).toEqual({
      productId: 'boot-1',
      analyticsRef: ANALYTICS_REF,
    });
  });

  it('carries the consent and the shopper identifiers as any request does', () => {
    let capture: boolean | undefined;
    const session = createSession({
      ...baseConfig,
      navigatorContextProvider: () => ({
        ...baseConfig.navigatorContextProvider(),
        referrer: 'https://store.example.com/',
        userAgent: 'Mozilla/5.0',
        capture,
      }),
      sessionToRestore: restoredShell(),
    });

    void click(session);
    capture = false;
    void click(session);

    expect(calls[0].request).toMatchObject({
      clientId: 'client-1',
      context: {
        capture: true,
        view: {referrer: 'https://store.example.com/'},
        user: {userAgent: 'Mozilla/5.0'},
      },
    });
    expect(calls[1].request).not.toHaveProperty('clientId');
    expect(calls[1].request.context).toMatchObject({
      capture: false,
      view: {url: 'https://store.example.com/search', referrer: null},
      user: {userAgent: null},
    });
  });
});

describe('an action not announced as log-only', () => {
  beforeEach(() => {
    calls = [];
    callMock.mockReset();
    answerEveryCallWithAStream();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  it('is withheld while a turn streams, as any ordinary action', async () => {
    const session = createSession({
      ...baseConfig,
      sessionToRestore: restoredShell({metadata: {}}),
    });
    const prompt = session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'boots'}});
    await vi.waitFor(() => expect(calls).toHaveLength(1));

    await click(session);

    expect(calls).toHaveLength(1);
    emptyRun(calls[0]);
    await prompt;
  });

  it('keeps the abort signal of an ordinary concurrent action, without keepalive', () => {
    const session = createSession({
      ...baseConfig,
      sessionToRestore: restoredShell({
        metadata: {concurrentActions: {[SHELL_ID]: {[CLICK]: {logOnly: false}}}},
      }),
    });

    void click(session);

    expect(calls[0].options?.keepalive).toBeUndefined();
    expect(calls[0].options?.signal).toBeInstanceOf(AbortSignal);
  });
});
