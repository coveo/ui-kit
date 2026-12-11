import type {Dispatch} from '@reduxjs/toolkit';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import type {NavigatorContext} from '../../../../../app/navigator-context-provider.js';
import {renewAccessToken} from '../../../../../app/renew-access-token-middleware.js';
import {getConfigurationInitialState} from '../../../../../features/configuration/configuration-state.js';
import {
  activeFollowUpStartFailed,
  createFollowUpAnswer,
} from '../../../../../features/follow-up-answers/follow-up-answers-actions.js';
import type {ConfigurationSection} from '../../../../../state/state-sections.js';
import {createFollowUpAgent, type FollowUpAgent} from './follow-up-agent.js';
import {createFollowUpRunner} from './follow-up-agent-runner.js';
import {createFollowUpStrategy} from './follow-up-answer-strategy.js';

vi.mock('./follow-up-agent.js', () => ({
  createFollowUpAgent: vi.fn(),
}));

vi.mock('./follow-up-answer-strategy.js', () => ({
  createFollowUpStrategy: vi.fn(),
}));

vi.mock('../../../../../app/renew-access-token-middleware.js', () => ({
  renewAccessToken: vi.fn(),
}));

describe('createFollowUpRunner', () => {
  const agentId = 'agent-xyz';
  const proxyBaseUrl = 'https://search-proxy.example.com';
  const runParams = {
    question: 'Could you elaborate?',
    conversationId: 'conversation-123',
    conversationToken: 'conversation-token-123',
  };
  const runAgentMock = vi.fn();
  const abortRunMock = vi.fn();
  const mockAgent = {
    runAgent: runAgentMock,
    abortRun: abortRunMock,
  } as unknown as FollowUpAgent;
  const dispatch = vi.fn() as unknown as Dispatch;
  const navigatorContext: NavigatorContext = {
    referrer: null,
    userAgent: null,
    location: null,
    clientId: 'client-id',
  };
  const navigatorProvider = vi.fn(() => navigatorContext);
  const exampleStrategy = {onRunStartedEvent: () => {}};

  const buildState = (
    configuration: Partial<ConfigurationSection['configuration']> = {},
    apiBaseUrl?: string
  ): ConfigurationSection => {
    const initialConfiguration = getConfigurationInitialState();
    return {
      configuration: {
        ...initialConfiguration,
        organizationId: 'org-123',
        environment: 'prod',
        accessToken: 'initial-token',
        ...configuration,
        search: {...initialConfiguration.search, apiBaseUrl},
      },
    };
  };

  beforeEach(() => {
    vi.clearAllMocks();
    runAgentMock.mockReset();
    runAgentMock.mockResolvedValue(undefined);
    abortRunMock.mockReset();
    vi.mocked(createFollowUpStrategy).mockReturnValue(exampleStrategy);
    vi.mocked(createFollowUpAgent).mockReturnValue(mockAgent);
  });

  it('creates the agent on the organization endpoint when no proxy is configured', async () => {
    const runner = createFollowUpRunner(agentId);

    await runner.run(runParams, buildState(), dispatch, navigatorProvider);

    expect(createFollowUpAgent).toHaveBeenCalledWith(
      agentId,
      'org-123',
      'prod',
      undefined,
      expect.any(Function)
    );
  });

  it('creates the agent with the search API base URL (proxy) when one is configured', async () => {
    const runner = createFollowUpRunner(agentId);

    await runner.run(runParams, buildState({}, proxyBaseUrl), dispatch, navigatorProvider);

    expect(createFollowUpAgent).toHaveBeenCalledWith(
      agentId,
      'org-123',
      'prod',
      proxyBaseUrl,
      expect.any(Function)
    );
  });

  it('resolves the organization, environment and proxy from the state of each run', async () => {
    const runner = createFollowUpRunner(agentId);

    await runner.run(runParams, buildState(), dispatch, navigatorProvider);
    await runner.run(
      runParams,
      buildState({organizationId: 'other-org', environment: 'hipaa'}, proxyBaseUrl),
      dispatch,
      navigatorProvider
    );

    expect(createFollowUpAgent).toHaveBeenNthCalledWith(
      2,
      agentId,
      'other-org',
      'hipaa',
      proxyBaseUrl,
      expect.any(Function)
    );
  });

  it('sends the access token of the state of each run', async () => {
    const runner = createFollowUpRunner(agentId);

    await runner.run(runParams, buildState(), dispatch, navigatorProvider);
    await runner.run(
      runParams,
      buildState({accessToken: 'renewed-token'}),
      dispatch,
      navigatorProvider
    );

    expect(runAgentMock.mock.calls[0][0].forwardedProps.accessToken).toBe('initial-token');
    expect(runAgentMock.mock.calls[1][0].forwardedProps.accessToken).toBe('renewed-token');
  });

  it('gives the agent a function that renews the access token through the engine', async () => {
    const runner = createFollowUpRunner(agentId);
    vi.mocked(renewAccessToken).mockResolvedValueOnce('renewed-token');

    await runner.run(runParams, buildState(), dispatch, navigatorProvider);
    const renewAgentAccessToken = vi.mocked(createFollowUpAgent).mock.calls[0][4]!;

    await expect(renewAgentAccessToken()).resolves.toBe('renewed-token');
    expect(renewAccessToken).toHaveBeenCalledWith(dispatch);
  });

  it('creates the follow-up answer, then runs the agent with the forwarded props', async () => {
    const runner = createFollowUpRunner(agentId);

    await runner.run(runParams, buildState(), dispatch, navigatorProvider);

    expect(dispatch).toHaveBeenNthCalledWith(
      1,
      createFollowUpAnswer({question: runParams.question})
    );
    const createFollowUpAnswerCallOrder = vi.mocked(dispatch).mock.invocationCallOrder[0];
    const runAgentCallOrder = runAgentMock.mock.invocationCallOrder[0];
    expect(createFollowUpAnswerCallOrder).toBeLessThan(runAgentCallOrder);
    expect(createFollowUpStrategy).toHaveBeenCalledWith(dispatch);
    expect(navigatorProvider).toHaveBeenCalled();
    expect(runAgentMock).toHaveBeenCalledWith(
      {
        forwardedProps: {
          q: runParams.question,
          analytics: expect.objectContaining({clientId: 'client-id'}),
          conversationId: runParams.conversationId,
          conversationToken: runParams.conversationToken,
          accessToken: 'initial-token',
        },
      },
      exampleStrategy
    );
  });

  it('aborts the previous run before starting a new one', async () => {
    const runner = createFollowUpRunner(agentId);

    await Promise.all([
      runner.run(runParams, buildState(), dispatch, navigatorProvider),
      runner.run(runParams, buildState(), dispatch, navigatorProvider),
    ]);

    expect(abortRunMock).toHaveBeenCalledTimes(1);
  });

  it('exposes an abortRun helper that cancels the active agent', async () => {
    const runner = createFollowUpRunner(agentId);

    await runner.run(runParams, buildState(), dispatch, navigatorProvider);
    mockAgent.isRunning = true;
    runner.abortRun();

    expect(abortRunMock).toHaveBeenCalledTimes(1);
    expect(mockAgent.isRunning).toBe(false);
  });

  it('dispatches activeFollowUpStartFailed when the agent fails to start', async () => {
    const runner = createFollowUpRunner(agentId);
    const error = new Error('network down');
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    runAgentMock.mockRejectedValueOnce(error);

    await runner.run(runParams, buildState(), dispatch, navigatorProvider);

    expect(dispatch).toHaveBeenCalledWith(
      activeFollowUpStartFailed({
        message: 'An error occurred while starting the follow-up answer generation.',
      })
    );
    expect(consoleSpy).toHaveBeenCalledWith('Error running the follow-up agent:', error);
    consoleSpy.mockRestore();
  });

  it('dispatches activeFollowUpStartFailed when the agent cannot be created', async () => {
    const runner = createFollowUpRunner(agentId);
    const error = new Error('Missing required parameters for answer endpoint');
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(createFollowUpAgent).mockImplementationOnce(() => {
      throw error;
    });

    await runner.run(runParams, buildState({organizationId: ''}), dispatch, navigatorProvider);

    expect(runAgentMock).not.toHaveBeenCalled();
    expect(dispatch).toHaveBeenCalledWith(
      activeFollowUpStartFailed({
        message: 'An error occurred while starting the follow-up answer generation.',
      })
    );
    expect(consoleSpy).toHaveBeenCalledWith('Error running the follow-up agent:', error);
    consoleSpy.mockRestore();
  });
});
