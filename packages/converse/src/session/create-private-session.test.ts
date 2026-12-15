import {beforeEach, describe, expect, it, vi} from 'vitest';

const callMock =
  vi.fn<
    (
      request: Record<string, unknown>,
      configuration: unknown,
      options?: {signal?: AbortSignal}
    ) => Promise<{success: true; data: {stream: ReadableStream<Uint8Array>}}>
  >();

vi.mock('@/src/internal/api/unified/unified-endpoint-client.js', () => ({
  createUnifiedEndpointClient: () => ({call: callMock}),
}));

import {z} from 'zod/v4';
import type {ContractsSchema} from './contracts.js';
import {createPrivateSession, type PrivateSessionConfig} from './create-private-session.js';
import {createSession} from './create-session.js';

const contracts = z.discriminatedUnion('component', [
  z.strictObject({
    component: z.literal('SessionShell'),
    actions: z.strictObject({initialize: z.strictObject({payload: z.strictObject({})})}).optional(),
  }),
  z.strictObject({
    component: z.literal('Pagination'),
    actions: z
      .strictObject({
        selectPage: z.strictObject({payload: z.strictObject({page: z.number().int().min(0)})}),
      })
      .optional(),
  }),
  z.strictObject({
    component: z.literal('NextActionsBar'),
    actions: z
      .strictObject({
        selectAction: z.strictObject({payload: z.strictObject({actionId: z.string()})}),
      })
      .optional(),
  }),
]) as unknown as ContractsSchema;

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

const SELECT_PAGE = {
  name: 'selectPage',
  surfaceId: 'commerce-search-surface',
  sourceComponentId: 'pagination_1',
  context: {page: 2},
};

const encoder = new TextEncoder();

/** Answers every call with a stream that sends `activities` and then ends. */
function answerWith(...activities: Record<string, unknown>[]): void {
  callMock.mockImplementation(async () => ({
    success: true,
    data: {
      stream: new ReadableStream<Uint8Array>({
        start(controller) {
          for (const activity of activities) {
            controller.enqueue(encoder.encode(`data: ${JSON.stringify(activity)}\n\n`));
          }
          controller.close();
        },
      }),
    },
  }));
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

const LOCALE = {language: 'fr', country: 'CA', currency: 'CAD'};

const navigatorContextProvider = () => ({
  clientId: 'client-1',
  location: null,
  referrer: null,
  userAgent: null,
  ...LOCALE,
});

function requests(): Record<string, unknown>[] {
  return callMock.mock.calls.map(([request]) => request);
}

function config(overrides: Partial<PrivateSessionConfig> = {}): PrivateSessionConfig {
  return {
    contracts,
    catalogId: 'catalog-1',
    organizationId: 'org-1',
    accessToken: 'token-1',
    navigatorContextProvider,
    initialize: false,
    ...overrides,
  };
}

/** Sends `initialize`, a prompt and a component action, in that order. */
async function sendEachRequestKind(overrides: Partial<PrivateSessionConfig>) {
  const session = createPrivateSession(config({...overrides, initialize: true}));
  await flush();
  await session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'find shoes'}});
  await session.dispatchAction(SELECT_PAGE);
  const sent = requests();
  expect(sent.map((request) => (request.action as {name: string} | null)?.name)).toEqual([
    'initialize',
    undefined,
    'selectPage',
  ]);
  return {session, sent};
}

describe('createPrivateSession', () => {
  beforeEach(() => {
    callMock.mockReset();
    answerWith({type: 'RUN_STARTED'}, PAGINATION_SURFACE, {type: 'RUN_FINISHED'});
  });

  it('sends the navigator locale, and no agent configuration or tracking id, on initialize, prompt and action', async () => {
    const {session, sent} = await sendEachRequestKind({});

    for (const request of sent) {
      expect(request).toMatchObject(LOCALE);
      expect(request).not.toHaveProperty('agentConfigurationId');
      expect(request).not.toHaveProperty('trackingId');
    }
    expect(sent[1]).toMatchObject({message: 'find shoes'});
    expect(session.actionError).toBeUndefined();
  });

  it('sends the ids when they are set, alongside the locale', async () => {
    const {sent} = await sendEachRequestKind({
      agentConfigurationId: 'agent-configuration-1',
      trackingId: 'tracking-1',
    });

    for (const request of sent) {
      expect(request).toMatchObject({
        ...LOCALE,
        agentConfigurationId: 'agent-configuration-1',
        trackingId: 'tracking-1',
      });
    }
  });

  it('leaves out an id that is not set', async () => {
    const {sent} = await sendEachRequestKind({trackingId: 'tracking-1'});

    for (const request of sent) {
      expect(request).toMatchObject({...LOCALE, trackingId: 'tracking-1'});
      expect(request).not.toHaveProperty('agentConfigurationId');
    }
  });

  it('sends the catalog ID as the renderer capabilities on initialize, prompt and action', async () => {
    const catalogId = 'https://schema.converse.coveo.com/a2-ui/v1.3/catalog.json';
    const {sent} = await sendEachRequestKind({catalogId});

    for (const request of sent) {
      expect(request.a2uiRendererCapabilities).toEqual({
        '1.0': {supportedCatalogIds: [catalogId]},
      });
    }
  });

  it.each([undefined, '', '  '])('throws when the catalogId is %j', (catalogId) => {
    expect(() => createPrivateSession(config({catalogId: catalogId as never}))).toThrow(
      'catalogId'
    );
  });

  it('throws when the navigatorContextProvider is missing', () => {
    expect(() =>
      createPrivateSession(config({navigatorContextProvider: undefined as never}))
    ).toThrow('navigatorContextProvider');
  });

  it('throws when the contracts do not declare SessionShell, unless initialize is false', () => {
    const withoutShell = z.discriminatedUnion('component', [
      z.strictObject({component: z.literal('Pagination')}),
    ]) as unknown as ContractsSchema;

    expect(() => createPrivateSession(config({contracts: withoutShell, initialize: true}))).toThrow(
      'requires contracts that declare SessionShell.'
    );
    expect(() => createPrivateSession(config({contracts: withoutShell}))).not.toThrow();
  });

  it('sends initialize when the SessionShell of the contracts declares none (converse-schema ADR-033)', async () => {
    const shellWithoutInitialize = z.discriminatedUnion('component', [
      z.strictObject({component: z.literal('SessionShell')}),
      z.strictObject({component: z.literal('Pagination')}),
    ]) as unknown as ContractsSchema;
    answerWith({type: 'RUN_STARTED'}, {type: 'RUN_FINISHED'});

    createPrivateSession(config({contracts: shellWithoutInitialize, initialize: true}));
    await flush();

    expect(requests()).toEqual([
      expect.objectContaining({action: expect.objectContaining({name: 'initialize'})}),
    ]);
  });

  it.each(['language', 'country', 'currency'])(
    'fails the run, without a request, when the navigator %s is blank',
    async (key) => {
      const session = createPrivateSession(
        config({navigatorContextProvider: () => ({...navigatorContextProvider(), [key]: ' '})})
      );

      await session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'find shoes'}});

      expect(callMock).not.toHaveBeenCalled();
      expect(session.turns.at(-1)?.error).toContain(key);
    }
  );

  it('does not throw when the ids are blank, and sends them as they are', async () => {
    const session = createPrivateSession(config({agentConfigurationId: '', trackingId: '  '}));

    await session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'find shoes'}});

    expect(requests()[0]).toMatchObject({agentConfigurationId: '', trackingId: '  '});
  });

  it('sends its locale with an action the producer announces as concurrent', async () => {
    answerWith(
      {type: 'RUN_STARTED', conversationSessionId: 'session-1', conversationToken: 'token-1'},
      {
        ...PAGINATION_SURFACE,
        metadata: {concurrentActions: {'commerce-search-surface': {selectPage: {}}}},
      },
      {type: 'RUN_FINISHED'}
    );
    const session = createPrivateSession(config());
    await session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'find shoes'}});

    await session.dispatchAction(SELECT_PAGE);

    expect(requests()).toHaveLength(2);
    expect(requests()[1]).toMatchObject({...LOCALE, action: {name: 'selectPage'}});
    expect(requests()[1]).not.toHaveProperty('agentConfigurationId');
  });

  it('takes the session keys of the public session, and exposes them', async () => {
    const sessionId = '0b5b8e0e-4f1a-4c51-9d3c-5d2f9f6e8a11';
    const session = createPrivateSession(config({sessionId, sessionToken: 'token-of-session'}));

    await session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'find shoes'}});

    expect(requests()[0]).toMatchObject({
      conversationSessionId: sessionId,
      conversationToken: 'token-of-session',
    });
    expect(session.sessionId).toBe(sessionId);
    expect(() => createPrivateSession(config({sessionId: 'not-a-uuid'}))).toThrow('UUID');
  });

  describe('server turn id', () => {
    /** Answers the next call only, with a stream that sends `activities` and then ends. */
    function answerNextWith(...activities: Record<string, unknown>[]): void {
      callMock.mockImplementationOnce(async () => ({
        success: true,
        data: {
          stream: new ReadableStream<Uint8Array>({
            start(controller) {
              for (const activity of activities) {
                controller.enqueue(encoder.encode(`data: ${JSON.stringify(activity)}\n\n`));
              }
              controller.close();
            },
          }),
        },
      }));
    }

    const runStarted = (turnId: string) => ({
      type: 'RUN_STARTED',
      threadId: 'session-1',
      runId: `run-of-${turnId}`,
      turnId,
    });

    it('keeps the turnId of the RUN_STARTED that opened the turn', async () => {
      answerNextWith(runStarted('server-turn-1'), PAGINATION_SURFACE, {type: 'RUN_FINISHED'});
      const session = createPrivateSession(config());

      await session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'find shoes'}});

      expect(session.turns).toHaveLength(1);
      expect(session.turns[0].serverTurnId).toBe('server-turn-1');
      expect(session.turns[0].id).not.toBe('server-turn-1');
      expect(session.getSnapshot().turns[0].serverTurnId).toBe('server-turn-1');
    });

    it('leaves it absent when the gateway sends none', async () => {
      const session = createPrivateSession(config());

      await session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'find shoes'}});

      expect(session.turns[0]).not.toHaveProperty('serverTurnId');
    });

    it('keeps it when a component action that opens no turn streams into the turn', async () => {
      answerNextWith(runStarted('server-turn-1'), PAGINATION_SURFACE, {type: 'RUN_FINISHED'});
      answerNextWith(runStarted('server-turn-2'), PAGINATION_SURFACE, {type: 'RUN_FINISHED'});
      const session = createPrivateSession(config());
      await session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'find shoes'}});

      await session.dispatchAction(SELECT_PAGE);

      expect(requests()).toHaveLength(2);
      expect(session.turns).toHaveLength(1);
      expect(session.turns[0].serverTurnId).toBe('server-turn-1');
    });

    it('takes the turnId of the retry', async () => {
      answerNextWith(runStarted('server-turn-1'), {type: 'RUN_ERROR', message: 'boom'});
      answerNextWith(runStarted('server-turn-2'), PAGINATION_SURFACE, {type: 'RUN_FINISHED'});
      const session = createPrivateSession(config());
      await session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'find shoes'}});
      expect(session.turns[0].serverTurnId).toBe('server-turn-1');

      session.retry(session.turns[0].id);
      await flush();

      expect(session.turns[0].status).toBe('complete');
      expect(session.turns[0].serverTurnId).toBe('server-turn-2');
    });

    describe('of an action that opens a turn', () => {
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

      const SELECT_ACTION = {
        name: 'selectAction',
        surfaceId: 'next-actions-surface',
        sourceComponentId: 'root',
        context: {actionId: 'more-jackets'},
      };

      async function answeredPrompt() {
        answerNextWith(runStarted('server-turn-1'), NEXT_ACTIONS_SURFACE, {type: 'RUN_FINISHED'});
        const session = createPrivateSession(config());
        await session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'jackets'}});
        return session;
      }

      it('keeps the turnId of the RUN_STARTED that opened the turn', async () => {
        const session = await answeredPrompt();
        answerNextWith(runStarted('server-turn-2'), PAGINATION_SURFACE, {type: 'RUN_FINISHED'});

        await session.dispatchAction(SELECT_ACTION);

        expect(session.turns).toHaveLength(2);
        expect(session.turns[0].serverTurnId).toBe('server-turn-1');
        expect(session.turns[1].serverTurnId).toBe('server-turn-2');
      });

      it('takes the turnId of the retry', async () => {
        const session = await answeredPrompt();
        answerNextWith(runStarted('server-turn-2'), {type: 'RUN_ERROR', message: 'boom'});
        await session.dispatchAction(SELECT_ACTION);
        expect(session.turns[1]).toMatchObject({status: 'error', serverTurnId: 'server-turn-2'});
        answerNextWith(runStarted('server-turn-3'), PAGINATION_SURFACE, {type: 'RUN_FINISHED'});

        session.retry(session.turns[1].id);
        await flush();

        expect(requests()).toHaveLength(3);
        expect(session.turns).toHaveLength(2);
        expect(session.turns[1]).toMatchObject({status: 'complete', serverTurnId: 'server-turn-3'});
      });
    });

    it('keeps it through serialize and restore', async () => {
      answerNextWith(runStarted('server-turn-1'), PAGINATION_SURFACE, {type: 'RUN_FINISHED'});
      const session = createPrivateSession(config());
      await session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'find shoes'}});

      const serialized = session.serialize();
      const restored = createPrivateSession(config({sessionToRestore: serialized}));

      expect(serialized.turns[0].serverTurnId).toBe('server-turn-1');
      expect(restored.turns[0].serverTurnId).toBe('server-turn-1');
    });

    it('is not kept by the public createSession, live or restored', async () => {
      answerNextWith(runStarted('server-turn-1'), PAGINATION_SURFACE, {type: 'RUN_FINISHED'});
      const publicConfig = {
        ...config(),
        agentConfigurationId: 'agent-configuration-1',
        trackingId: 'tracking-1',
      };
      const session = createSession(publicConfig);
      await session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'find shoes'}});
      answerNextWith(runStarted('server-turn-2'), PAGINATION_SURFACE, {type: 'RUN_FINISHED'});
      const privateSession = createPrivateSession(config());
      await privateSession.dispatchAction({name: 'submitPrompt', payload: {prompt: 'find shoes'}});

      const restored = createSession({
        ...publicConfig,
        sessionToRestore: privateSession.serialize(),
      });

      expect(session.turns[0]).not.toHaveProperty('serverTurnId');
      expect(session.serialize().turns[0]).not.toHaveProperty('serverTurnId');
      expect(restored.turns[0]).not.toHaveProperty('serverTurnId');
    });
  });

  it('leaves the public createSession on its required ids and navigator locale', async () => {
    const session = createSession({
      contracts,
      catalogId: 'catalog-1',
      organizationId: 'org-1',
      accessToken: 'token-1',
      agentConfigurationId: 'agent-configuration-1',
      trackingId: 'tracking-1',
      navigatorContextProvider,
      initialize: false,
    });

    await session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'find shoes'}});

    expect(Object.keys(requests()[0]).sort()).toEqual(
      [
        'a2uiRendererCapabilities',
        'action',
        'agentConfigurationId',
        'context',
        'conversationSessionId',
        'conversationToken',
        'clientId',
        'country',
        'currency',
        'language',
        'message',
        'trackingId',
      ].sort()
    );
    expect(() =>
      createSession({
        ...config(),
        agentConfigurationId: '',
        trackingId: 't',
      })
    ).toThrow('agentConfigurationId');
  });
});
