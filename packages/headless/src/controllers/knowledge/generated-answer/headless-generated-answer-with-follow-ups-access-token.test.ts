/**
 * Regression tests for an access token that expires while an agent generated answer is displayed:
 * a follow-up question, or a retry of the answer, was sent with the expired token, and
 * `renewAccessToken` was never called.
 */
import {buildSearchEngine} from '../../../app/search-engine/search-engine.js';

import {
  setFollowUpAnswersConversationId,
  setFollowUpAnswersConversationToken,
  setIsEnabled,
} from '../../../features/follow-up-answers/follow-up-answers-actions.js';
import {generatedAnswerAnalyticsClient} from '../../../features/generated-answer/generated-answer-analytics-actions.js';
import {updateQuery} from '../../../features/query/query-actions.js';
import {queryReducer as query} from '../../../features/query/query-slice.js';
import {buildGeneratedAnswerWithFollowUps} from './headless-generated-answer-with-follow-ups.js';

import {buildSampleSearchEngineConfiguration} from '../../../app/search-engine/search-engine-configuration.js';
import {testSampleCredentials} from '../../../test/sample-credentials.js';
describe('generated answer with follow-ups, when the access token expires', () => {
  const agentId = 'agent-123';
  const question = 'Could you elaborate?';
  const renewedAccessToken = 'renewed-token';
  let fetchMock: ReturnType<typeof vi.fn>;
  let renewAccessToken: ReturnType<typeof vi.fn<() => Promise<string>>>;
  let agentResponses: Response[];

  const buildJwt = (expirationInSeconds: number) => {
    const toBase64Url = (value: object) =>
      btoa(JSON.stringify(value)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
    const nowInSeconds = Math.floor(Date.now() / 1000);
    return [
      toBase64Url({alg: 'HS256', typ: 'JWT'}),
      toBase64Url({exp: nowInSeconds + expirationInSeconds}),
      'signature',
    ].join('.');
  };

  const buildAgentStream = () =>
    new Response(
      [
        {type: 'RUN_STARTED', threadId: 'thread-1', runId: 'run-1'},
        {
          type: 'RUN_FINISHED',
          threadId: 'thread-1',
          runId: 'run-1',
          result: {completionReason: 'ANSWERED'},
        },
      ]
        .map((event) => `data: ${JSON.stringify(event)}\n\n`)
        .join(''),
      {status: 200, headers: {'Content-Type': 'text/event-stream'}}
    );

  const getAgentRequestAuthorizations = (endpoint: 'answer' | 'follow-up') =>
    fetchMock.mock.calls
      .filter(([url]) => String(url).endsWith(`/agents/${agentId}/${endpoint}`))
      .map(([, init]) => new Headers((init as RequestInit).headers).get('Authorization'));

  const buildController = (accessToken: string) => {
    const engine = buildSearchEngine({
      configuration: {
        ...buildSampleSearchEngineConfiguration(testSampleCredentials),
        accessToken,
        renewAccessToken,
        analytics: {enabled: false},
      },
    });
    const controller = buildGeneratedAnswerWithFollowUps(engine, generatedAnswerAnalyticsClient, {
      agentId,
    });
    engine.dispatch(setIsEnabled(true));
    engine.dispatch(setFollowUpAnswersConversationId('conversation-123'));
    engine.dispatch(setFollowUpAnswersConversationToken('conversation-token-123'));
    return {engine, controller};
  };

  const expectOneAnsweredFollowUp = (
    controller: ReturnType<typeof buildController>['controller']
  ) => {
    const {followUpAnswers} = controller.state.followUpAnswers;
    expect(followUpAnswers).toHaveLength(1);
    expect(followUpAnswers[0]).toMatchObject({question, answerId: 'run-1', isLoading: false});
    expect(followUpAnswers[0].error).toBeUndefined();
  };

  beforeEach(() => {
    agentResponses = [];
    renewAccessToken = vi.fn<() => Promise<string>>().mockResolvedValue(renewedAccessToken);
    fetchMock = vi.fn(async (url: string) =>
      String(url).includes(`/agents/${agentId}/`)
        ? (agentResponses.shift() ?? buildAgentStream())
        : new Response('{}')
    );
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('renews an expired token before it sends a follow-up question', async () => {
    const {controller} = buildController(buildJwt(-60));

    await controller.askFollowUp(question);

    expect(renewAccessToken).toHaveBeenCalledTimes(1);
    expect(getAgentRequestAuthorizations('follow-up')).toEqual([`Bearer ${renewedAccessToken}`]);
    expectOneAnsweredFollowUp(controller);
  });

  it.each([401, 419])(
    'renews the token and sends the follow-up question once more when the API answers HTTP %i',
    async (status) => {
      const initialAccessToken = buildJwt(3600);
      const {engine, controller} = buildController(initialAccessToken);
      agentResponses.push(new Response(null, {status}));

      await controller.askFollowUp(question);

      expect(renewAccessToken).toHaveBeenCalledTimes(1);
      expect(getAgentRequestAuthorizations('follow-up')).toEqual([
        `Bearer ${initialAccessToken}`,
        `Bearer ${renewedAccessToken}`,
      ]);
      expect(engine.state.configuration.accessToken).toBe(renewedAccessToken);
      expectOneAnsweredFollowUp(controller);
    }
  );

  it('fails only the follow-up question when the token cannot be renewed', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    renewAccessToken.mockRejectedValue(new Error('renewal service down'));
    const {engine, controller} = buildController(buildJwt(3600));
    agentResponses.push(new Response(null, {status: 419}));

    await controller.askFollowUp(question);

    expect(getAgentRequestAuthorizations('follow-up')).toHaveLength(1);
    const {followUpAnswers} = controller.state.followUpAnswers;
    expect(followUpAnswers).toHaveLength(1);
    expect(followUpAnswers[0]).toMatchObject({question, isLoading: false});
    expect(followUpAnswers[0].error?.message).toBe(
      'An error occurred while starting the follow-up answer generation.'
    );
    expect(engine.state.search.error).toBeNull();
  });

  it('drops a follow-up question when a search that waits on the same renewal starts a new conversation', async () => {
    const {engine, controller} = buildController(buildJwt(-60));

    engine.executeFirstSearch();
    await controller.askFollowUp(question);

    expect(renewAccessToken).toHaveBeenCalledTimes(1);
    expect(getAgentRequestAuthorizations('follow-up')).toEqual([]);
    expect(controller.state.followUpAnswers.followUpAnswers).toEqual([]);
  });

  it('drops a retry when a search that waits on the same renewal starts its own answer', async () => {
    const {engine, controller} = buildController(buildJwt(-60));
    engine.addReducers({query});
    engine.dispatch(updateQuery({q: 'How do I renew a token?'}));

    engine.executeFirstSearch();
    controller.retry();

    await vi.waitFor(() => expect(getAgentRequestAuthorizations('answer')).toHaveLength(1));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(renewAccessToken).toHaveBeenCalledTimes(1);
    expect(getAgentRequestAuthorizations('answer')).toEqual([`Bearer ${renewedAccessToken}`]);
  });

  it('renews an expired token before it retries the answer', async () => {
    const {controller} = buildController(buildJwt(-60));

    controller.retry();

    await vi.waitFor(() =>
      expect(getAgentRequestAuthorizations('answer')).toEqual([`Bearer ${renewedAccessToken}`])
    );
    expect(renewAccessToken).toHaveBeenCalledTimes(1);
  });
});
