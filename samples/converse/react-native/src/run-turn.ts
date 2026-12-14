import {createSession, type SessionSnapshot, type TurnStatus} from '@coveo/converse';
import {ComponentContractsSchema} from '@coveo/converse-schema';

/** The mock Converse API's schema route, as `pnpm --filter @coveo/mock-converse-api start` serves it. */
export const MOCK_ENDPOINT =
  'http://localhost:3456/schema/api/preview/organizations/mock-org/agents/commerce/agui/converse';

export interface TurnResult {
  status: TurnStatus | 'missing';
  /** The agent's messages, joined. */
  text: string;
  /** The A2UI messages the session holds once the turn ends. */
  a2uiMessageCount: number;
  error?: string;
}

export interface RunTurnOptions {
  endpoint: string;
  prompt: string;
  /** Called with each new snapshot while the turn streams. */
  onUpdate?: (result: TurnResult) => void;
}

/** Opens a session, submits one prompt and resolves once its turn ends. */
export async function runTurn({endpoint, prompt, onUpdate}: RunTurnOptions): Promise<TurnResult> {
  const clientId = crypto.randomUUID();
  const session = createSession({
    contracts: ComponentContractsSchema,
    endpoint,
    // The mock accepts any values; a real app passes its organization's.
    organizationId: 'mock-org',
    accessToken: 'mock-access-token',
    agentConfigurationId: '00000000-0000-0000-0000-000000000000',
    trackingId: 'react-native-sample',
    navigatorContextProvider: () => ({
      clientId,
      location: null,
      referrer: null,
      userAgent: 'converse-react-native-sample',
      language: 'en',
      country: 'US',
      currency: 'USD',
    }),
    commerceContextProvider: () => ({cart: []}),
    // The prompt below opens the session, so the session sends no `initialize` request first.
    initialize: false,
  });

  const unsubscribe = session.subscribe(() => onUpdate?.(toResult(session.getSnapshot())));
  try {
    await session.dispatchAction({name: 'submitPrompt', payload: {prompt}});
    return toResult(session.getSnapshot());
  } finally {
    unsubscribe();
  }
}

function toResult(snapshot: SessionSnapshot): TurnResult {
  const turn = snapshot.turns[snapshot.turns.length - 1];
  return {
    status: turn?.status ?? 'missing',
    text: turn?.response.agent?.messages.map((message) => message.content).join('\n') ?? '',
    a2uiMessageCount: snapshot.a2uiMessages.length,
    ...(turn?.error !== undefined && {error: turn.error}),
  };
}
