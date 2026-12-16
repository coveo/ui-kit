import fc from 'fast-check';
import {afterEach, describe, expect, it, vi} from 'vitest';

const callMock =
  vi.fn<
    (
      request: unknown,
      configuration: unknown,
      options?: {signal?: AbortSignal}
    ) => Promise<
      {success: true; data: {stream: ReadableStream<Uint8Array>}} | {success: false; error: string}
    >
  >();

vi.mock('@/src/internal/api/unified/unified-endpoint-client.js', () => ({
  createUnifiedEndpointClient: () => ({call: callMock}),
}));

import {z} from 'zod/v4';
import type {ContractsSchema} from './contracts.js';
import {createSession, type SessionConfig} from './create-session.js';

const contracts = z.discriminatedUnion('component', [
  z.strictObject({component: z.literal('SessionShell')}),
]) as unknown as ContractsSchema;

const baseConfig: SessionConfig = {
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
};

const encoder = new TextEncoder();
const frame = (event: Record<string, unknown>) =>
  encoder.encode(`data: ${JSON.stringify(event)}\n\n`);

const lifecycleEventType = fc.constantFrom(
  'RUN_STARTED',
  'RUN_FINISHED',
  'turn_started',
  'turn_complete',
  'error'
);
const eventWithoutAcceptedKeys = fc.oneof(
  lifecycleEventType.map((type) => ({type, includeKeys: false})),
  fc.constantFrom('UNKNOWN_EVENT', 'FUTURE_EVENT').map((type) => ({type, includeKeys: true}))
);

describe('session continuity keys (ADR-018)', () => {
  afterEach(() => {
    callMock.mockReset();
  });

  it('keeps keys from every lifecycle event form the session-level keys', async () => {
    await fc.assert(
      fc.asyncProperty(
        lifecycleEventType,
        fc.string({minLength: 1, maxLength: 24}),
        fc.string({minLength: 1, maxLength: 24}),
        async (type, sessionId, sessionToken) => {
          callMock.mockImplementationOnce(async () => ({
            success: true,
            data: {
              stream: new ReadableStream<Uint8Array>({
                start(controller) {
                  controller.enqueue(
                    frame({type, conversationSessionId: sessionId, conversationToken: sessionToken})
                  );
                  controller.enqueue(frame({type: 'RUN_FINISHED'}));
                  controller.close();
                },
              }),
            },
          }));

          const session = createSession(baseConfig);
          await session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'hello'}});

          expect(session.sessionId).toBe(sessionId);
          expect(session.sessionToken).toBe(sessionToken);
        }
      ),
      {numRuns: 50}
    );
  });

  it('does not adopt keys from an event type outside the lifecycle forms', async () => {
    await fc.assert(
      fc.asyncProperty(
        eventWithoutAcceptedKeys,
        fc.string({minLength: 1, maxLength: 24}),
        fc.string({minLength: 1, maxLength: 24}),
        async ({type, includeKeys}, sessionId, sessionToken) => {
          callMock.mockImplementationOnce(async () => ({
            success: true,
            data: {
              stream: new ReadableStream<Uint8Array>({
                start(controller) {
                  controller.enqueue(
                    frame({
                      type,
                      ...(includeKeys && {
                        conversationSessionId: sessionId,
                        conversationToken: sessionToken,
                      }),
                    })
                  );
                  controller.enqueue(frame({type: 'RUN_FINISHED'}));
                  controller.close();
                },
              }),
            },
          }));

          const session = createSession(baseConfig);
          await session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'hello'}});

          expect(session.sessionId).toBeUndefined();
          expect(session.sessionToken).toBeUndefined();
        }
      ),
      {numRuns: 50}
    );
  });

  it('notifies subscribers once for newly received keys and not for an event without keys', async () => {
    async function notificationsFor(keys?: {sessionId: string; sessionToken: string}) {
      callMock.mockReset();
      callMock.mockImplementationOnce(async () => ({
        success: true,
        data: {
          stream: new ReadableStream<Uint8Array>({
            start(controller) {
              controller.enqueue(
                frame({
                  type: 'RUN_STARTED',
                  ...(keys && {
                    conversationSessionId: keys.sessionId,
                    conversationToken: keys.sessionToken,
                  }),
                })
              );
              controller.enqueue(frame({type: 'RUN_FINISHED'}));
              controller.close();
            },
          }),
        },
      }));

      const session = createSession(baseConfig);
      let notifications = 0;
      session.subscribe(() => notifications++);
      await session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'hello'}});
      return notifications;
    }

    await fc.assert(
      fc.asyncProperty(
        fc.string({minLength: 1, maxLength: 24}),
        fc.string({minLength: 1, maxLength: 24}),
        async (sessionId, sessionToken) => {
          const withoutKeys = await notificationsFor();
          const withKeys = await notificationsFor({sessionId, sessionToken});

          expect(withKeys).toBe(withoutKeys + 1);
        }
      ),
      {numRuns: 30}
    );
  });
});
