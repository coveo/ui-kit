import {afterEach, beforeEach, describe, expect, it, vi, type MockInstance} from 'vitest';

/**
 * The app's own pages dispatch the actions of `SessionShell` other than `initialize` (ADR-022):
 * validated against `SessionShell`'s contract, and sent as log-only actions (ADR-021) with no
 * surface, no announcement and no token required.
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
      {success: true; data: {stream: ReadableStream<Uint8Array>}} | {success: false; error: string}
    >
  >();

vi.mock('@/src/internal/api/unified/unified-endpoint-client.js', () => ({
  createUnifiedEndpointClient: () => ({call: callMock}),
}));

import {z} from 'zod/v4';
import type {ContractsSchema} from './contracts.js';
import {createSession, type Session, type SessionConfig} from './create-session.js';
import {SERIALIZED_SESSION_VERSION, type SerializedSession} from './serialize.js';

const cartFields = {
  productId: z.string().min(1),
  name: z.string().optional(),
  price: z.number().nullable().optional(),
  quantity: z.number().int().min(1),
  operation: z.enum(['add', 'remove', 'setQuantity']),
};

const SessionShellSchema = z.looseObject({
  component: z.literal('SessionShell'),
  actions: z
    .object({
      initialize: z.object({payload: z.strictObject({})}),
      productView: z.object({
        payload: z.strictObject({
          productId: z.string().min(1),
          name: z.string().optional(),
          price: z.number().nullable().optional(),
        }),
      }),
      updateCart: z.object({payload: z.strictObject(cartFields)}),
      purchase: z.object({
        payload: z.strictObject({
          products: z.array(z.strictObject({productId: z.string().min(1), quantity: z.number()})),
          transaction: z.strictObject({id: z.string().min(1), revenue: z.number()}),
        }),
      }),
    })
    .optional(),
});

const ProductListSchema = z.looseObject({
  component: z.literal('ProductList'),
  actions: z
    .object({
      productClick: z.object({payload: z.strictObject({productId: z.string()})}),
    })
    .optional(),
});

const contracts = z.discriminatedUnion('component', [SessionShellSchema, ProductListSchema]);

const SHELL_ID = 'ui-shell';
const PRODUCT_VIEW = {
  event: {
    name: 'productView',
    context: {productId: 'boot-1', name: 'Waterproof Hiking Boot', price: 149.99},
  },
} as const;

const baseConfig: SessionConfig<typeof contracts> = {
  contracts,
  catalogId: 'catalog-1',
  organizationId: 'org-1',
  accessToken: 'token-1',
  agentConfigurationId: 'agent-configuration-1',
  trackingId: 'tracking-1',
  navigatorContextProvider: () => ({
    clientId: 'client-1',
    location: 'https://store.example.com/products/boot-1',
    referrer: null,
    userAgent: null,
    language: 'en',
    country: 'US',
    currency: 'USD',
  }),
  initialize: false,
};

function restoredSession(): SerializedSession {
  return {
    version: SERIALIZED_SESSION_VERSION,
    catalogId: 'catalog-1',
    sessionId: 'gateway-session',
    sessionToken: 'gateway-token',
    initialization: {activities: [], status: 'complete'},
    turns: [],
  };
}

const encoder = new TextEncoder();

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

interface Call {
  request: {
    message: string | null;
    action: Record<string, unknown> | null;
    clientId?: string;
    conversationSessionId?: string;
    conversationToken?: string;
    context: Record<string, unknown>;
  };
  options?: {signal?: AbortSignal; keepalive?: boolean};
  emit(event: Record<string, unknown>): void;
  close(): void;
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
    });
    return {success: true, data: {stream}};
  });
}

function emptyRun(call: Call): void {
  call.emit({type: 'RUN_STARTED'});
  call.emit({type: 'RUN_FINISHED'});
  call.close();
}

/** Dispatches a message the contracts' types may reject, as an untyped app would. */
function dispatchUntyped<TContracts extends ContractsSchema>(
  session: Session<TContracts>,
  message: unknown
) {
  return session.dispatchAction(message as Parameters<Session<TContracts>['dispatchAction']>[0]);
}

describe('page actions (ADR-022)', () => {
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

  it('reaches fetch before dispatchAction returns, with keepalive, no abort signal and no surface', () => {
    const session = createSession(baseConfig);

    void session.dispatchAction(PRODUCT_VIEW);

    expect(calls).toHaveLength(1);
    expect(calls[0].options).toEqual({keepalive: true});
    expect(calls[0].request.message).toBeNull();
    expect(calls[0].request.action).toEqual({
      name: 'productView',
      timestamp: expect.any(String),
      context: PRODUCT_VIEW.event.context,
    });
    expect(calls[0].request.action).not.toHaveProperty('surfaceId');
    expect(calls[0].request.action).not.toHaveProperty('sourceComponentId');
    expect(calls[0].request).toMatchObject({
      agentConfigurationId: 'agent-configuration-1',
      trackingId: 'tracking-1',
      language: 'en',
      country: 'US',
      currency: 'USD',
      a2uiRendererCapabilities: {'1.0': {supportedCatalogIds: ['catalog-1']}},
    });
  });

  it('sends updateCart and purchase with their payloads unchanged', () => {
    const session = createSession(baseConfig);
    const cartChange = {productId: 'boot-1', quantity: 2, operation: 'add'} as const;
    const order = {
      products: [{productId: 'boot-1', quantity: 2}],
      transaction: {id: 'order-1042', revenue: 299.98},
    };

    void session.dispatchAction({event: {name: 'updateCart', context: cartChange}});
    void session.dispatchAction({event: {name: 'purchase', context: order}});

    expect(calls.map((call) => call.request.action)).toEqual([
      {name: 'updateCart', timestamp: expect.any(String), context: cartChange},
      {name: 'purchase', timestamp: expect.any(String), context: order},
    ]);
  });

  it('is sent before the session has a token or a shell, without session keys', () => {
    const session = createSession(baseConfig);

    void session.dispatchAction(PRODUCT_VIEW);

    expect(session.sessionToken).toBeUndefined();
    expect(session.surfaces).toEqual([]);
    expect(calls[0].request.conversationSessionId).toBeUndefined();
    expect(calls[0].request.conversationToken).toBeUndefined();
  });

  it("carries the session's keys once it has them", () => {
    const session = createSession({...baseConfig, sessionToRestore: restoredSession()});

    void session.dispatchAction(PRODUCT_VIEW);

    expect(calls[0].request).toMatchObject({
      conversationSessionId: 'gateway-session',
      conversationToken: 'gateway-token',
    });
  });

  it("carries the keys from initialize's answer, while initialize still streams", async () => {
    const session = createSession({...baseConfig, initialize: true});
    await vi.waitFor(() => expect(calls).toHaveLength(1));
    calls[0].emit({
      type: 'RUN_STARTED',
      conversationSessionId: 'gateway-session',
      conversationToken: 'gateway-token',
    });
    await vi.waitFor(() => expect(session.sessionToken).toBe('gateway-token'));

    void session.dispatchAction(PRODUCT_VIEW);

    expect(session.request).toEqual({kind: 'initialize'});
    expect(calls[1].request).toMatchObject({
      action: {name: 'productView'},
      conversationSessionId: 'gateway-session',
      conversationToken: 'gateway-token',
    });
    calls[0].emit({type: 'RUN_FINISHED'});
    calls[0].close();
    await vi.waitFor(() => expect(session.request).toBeUndefined());
  });

  it('does not suppress initialize when dispatched in the same task, and is sent while it streams', async () => {
    const session = createSession({...baseConfig, initialize: true});

    void session.dispatchAction(PRODUCT_VIEW);
    await vi.waitFor(() => expect(calls).toHaveLength(2));
    void session.dispatchAction(PRODUCT_VIEW);

    expect(calls.map((call) => call.request.action?.name)).toEqual([
      'productView',
      'initialize',
      'productView',
    ]);
    expect(session.request).toEqual({kind: 'initialize'});
    emptyRun(calls[1]);
    await vi.waitFor(() => expect(session.request).toBeUndefined());
  });

  it('is sent after initialize failed', async () => {
    const session = createSession({...baseConfig, initialize: true});
    await vi.waitFor(() => expect(calls).toHaveLength(1));
    calls[0].emit({type: 'RUN_ERROR', message: 'Unavailable'});
    calls[0].close();
    await vi.waitFor(() => expect(session.initialization?.status).toBe('error'));

    void session.dispatchAction(PRODUCT_VIEW);

    expect(calls).toHaveLength(2);
    expect(calls[1].request.action?.name).toBe('productView');
  });

  it('is sent at once while a turn streams, and neither cancel() nor a newer dispatch aborts it', async () => {
    const session = createSession(baseConfig);
    const prompt = session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'boots'}});
    await vi.waitFor(() => expect(calls).toHaveLength(1));
    const request = session.request;

    const first = session.dispatchAction(PRODUCT_VIEW);
    const second = session.dispatchAction(PRODUCT_VIEW);
    session.cancel();
    await prompt;

    expect(calls).toHaveLength(3);
    expect(calls.slice(1).map((call) => call.options)).toEqual([
      {keepalive: true},
      {keepalive: true},
    ]);
    expect(request).toEqual({kind: 'prompt', turnId: expect.any(String)});
    emptyRun(calls[1]);
    emptyRun(calls[2]);
    await Promise.all([first, second]);
    expect(warned('failed')).toBe(false);
  });

  it('applies nothing from its answer, opens no turn, sets no request and is listed nowhere', async () => {
    const session = createSession(baseConfig);
    const changes: unknown[] = [];
    session.subscribe(() => changes.push(session.getSnapshot()));

    const viewed = session.dispatchAction(PRODUCT_VIEW);
    expect(session.request).toBeUndefined();
    calls[0].emit({type: 'RUN_STARTED', conversationSessionId: 's', conversationToken: 't'});
    calls[0].emit({
      type: 'ACTIVITY_SNAPSHOT',
      messageId: 'shell',
      activityType: 'a2ui-surface',
      content: {
        messages: [
          {
            version: '1.0',
            createSurface: {
              surfaceId: SHELL_ID,
              catalogId: 'commerce',
              components: [{id: 'root', component: 'SessionShell'}],
            },
          },
        ],
      },
    });
    calls[0].emit({type: 'RUN_FINISHED'});
    calls[0].close();
    await viewed;

    expect(changes).toEqual([]);
    expect(session.turns).toEqual([]);
    expect(session.initialization).toBeUndefined();
    expect(session.surfaces).toEqual([]);
    expect(session.a2uiMessages).toEqual([]);
    expect(session.sessionId).toBeUndefined();
    expect(session.sessionToken).toBeUndefined();
    expect(session.actionError).toBeUndefined();
    expect(session.concurrentRequests).toEqual([]);
    expect(session.concurrentFailures).toEqual([]);
  });

  it('reports a failure only as a development warning, and does not retry it', async () => {
    const session = createSession(baseConfig);

    const viewed = session.dispatchAction(PRODUCT_VIEW);
    calls[0].emit({type: 'RUN_ERROR', message: 'Too many log actions', code: 'THROTTLED'});
    calls[0].close();
    await viewed;
    callMock.mockResolvedValueOnce({success: false, error: 'Network error'});
    await session.dispatchAction(PRODUCT_VIEW);

    expect(warned('productView failed: Too many log actions')).toBe(true);
    expect(warned('productView failed: Network error')).toBe(true);
    expect(callMock).toHaveBeenCalledTimes(2);
    expect(session.actionError).toBeUndefined();
    expect(session.concurrentFailures).toEqual([]);
  });

  it('reports a stream that ends without a terminal event', async () => {
    const session = createSession(baseConfig);

    const viewed = session.dispatchAction(PRODUCT_VIEW);
    calls[0].emit({type: 'RUN_STARTED'});
    calls[0].close();
    await viewed;
    await flush();

    expect(warned('productView failed: Stream ended without a terminal event.')).toBe(true);
  });

  it('withholds initialize, which only the session sends', async () => {
    const session = createSession(baseConfig);

    await dispatchUntyped(session, {event: {name: 'initialize', context: {}}});

    expect(calls).toEqual([]);
    expect(warned('initialize is sent by the session itself')).toBe(true);
    expect(session.initialization).toBeUndefined();
  });

  it.each([
    ['an unknown action', {event: {name: 'productClick', context: {productId: 'boot-1'}}}],
    ['an invalid payload', {event: {name: 'productView', context: {productId: ''}}}],
    [
      'an analyticsRef',
      {event: {name: 'productView', context: {productId: 'boot-1', analyticsRef: 'djE.e30'}}},
    ],
    ['no payload', {event: {name: 'productView'}}],
  ])('withholds %s, validated against SessionShell', async (_case, message) => {
    const session = createSession(baseConfig);

    await dispatchUntyped(session, message);

    expect(calls).toEqual([]);
    expect(warned(`page action "${message.event.name}" withheld`)).toBe(true);
  });

  it('withholds every page action when the contracts declare no SessionShell', async () => {
    const session = createSession({
      ...baseConfig,
      contracts: z.discriminatedUnion('component', [
        ProductListSchema,
      ]) as unknown as ContractsSchema,
    });

    await dispatchUntyped(session, PRODUCT_VIEW);

    expect(calls).toEqual([]);
    expect(warned('no action contract for component "SessionShell"')).toBe(true);
  });

  it.each([
    ['no event', {event: null}],
    ['an event with no name', {event: {context: {}}}],
  ])('withholds a page action with %s', async (_case, message) => {
    const session = createSession(baseConfig);

    await dispatchUntyped(session, message);

    expect(calls).toEqual([]);
    expect(warned('a page action needs an `event` with a `name`')).toBe(true);
  });

  it('settles with a warning when the navigator context cannot be read', async () => {
    const session = createSession({
      ...baseConfig,
      navigatorContextProvider: () => {
        throw new Error('No navigator context');
      },
    });

    await session.dispatchAction(PRODUCT_VIEW);

    expect(calls).toEqual([]);
    expect(warned('productView failed: No navigator context')).toBe(true);
  });

  it('carries the consent and withholds the shopper identifiers without it', () => {
    let capture: boolean | undefined;
    const session = createSession({
      ...baseConfig,
      navigatorContextProvider: () => ({
        ...baseConfig.navigatorContextProvider(),
        referrer: 'https://store.example.com/',
        userAgent: 'Mozilla/5.0',
        capture,
      }),
    });

    void session.dispatchAction(PRODUCT_VIEW);
    capture = false;
    void session.dispatchAction(PRODUCT_VIEW);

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
      view: {url: 'https://store.example.com/products/boot-1', referrer: null},
      user: {userAgent: null},
    });
  });

  it("carries the commerce context the app's provider returns", () => {
    const session = createSession({
      ...baseConfig,
      commerceContextProvider: () => ({
        cart: [{productId: 'boot-1', name: 'Boot', quantity: 1, price: 149.99}],
      }),
    });

    void session.dispatchAction(PRODUCT_VIEW);

    expect(calls[0].request.context).toMatchObject({
      cart: [{productId: 'boot-1', name: 'Boot', quantity: 1, price: 149.99}],
    });
  });
});
