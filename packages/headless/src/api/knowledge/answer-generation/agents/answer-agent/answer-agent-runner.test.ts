/* oxlint-disable @typescript-eslint/no-explicit-any -- unit test */

import type {Dispatch} from '@reduxjs/toolkit';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import type {NavigatorContext} from '../../../../../app/navigator-context-provider.js';
import {renewAccessToken} from '../../../../../app/renew-access-token-middleware.js';
import {
  selectAccessToken,
  selectAgentId,
  selectDebugAgentSession,
  selectEnvironment,
  selectOrganizationId,
  selectSearchApiBaseUrl,
} from '../../../../../features/configuration/configuration-selectors.js';
import {
  setIsLoading,
  updateError,
} from '../../../../../features/generated-answer/generated-answer-actions.js';
import {constructGenerateHeadAnswerParams} from '../../../../../features/generated-answer/generated-answer-request.js';
import {type AnswerAgent, createAnswerAgent} from './answer-agent.js';
import {createAnswerRunner} from './answer-agent-runner.js';
import {createHeadAnswerStrategy} from './head-answer-strategy.js';

vi.mock('./answer-agent.js', () => ({
  createAnswerAgent: vi.fn(),
}));

vi.mock('../../../../../features/configuration/configuration-selectors.js', () => ({
  selectAgentId: vi.fn(),
  selectOrganizationId: vi.fn(),
  selectEnvironment: vi.fn(),
  selectAccessToken: vi.fn(),
  selectDebugAgentSession: vi.fn(),
  selectSearchApiBaseUrl: vi.fn(),
}));

vi.mock('../../../../../features/generated-answer/generated-answer-request.js', () => ({
  constructGenerateHeadAnswerParams: vi.fn(),
}));

vi.mock('./head-answer-strategy.js', () => ({
  createHeadAnswerStrategy: vi.fn(),
}));

vi.mock('../../../../../app/renew-access-token-middleware.js', () => ({
  renewAccessToken: vi.fn(),
}));

describe('createAnswerRunner', () => {
  const runAgentMock = vi.fn();
  const abortRunMock = vi.fn();
  const mockAgent = {
    runAgent: runAgentMock,
    abortRun: abortRunMock,
  } as unknown as AnswerAgent;
  const state = {mock: 'state'} as any;
  const dispatch = vi.fn() as unknown as Dispatch;
  const navigatorContext: NavigatorContext = {
    referrer: null,
    userAgent: null,
    location: null,
    clientId: 'client-id',
  };
  const navigatorProvider = vi.fn(() => navigatorContext);
  const exampleStrategy = {onRunStartedEvent: () => {}};

  beforeEach(() => {
    vi.clearAllMocks();
    runAgentMock.mockReset();
    runAgentMock.mockResolvedValue(undefined);
    abortRunMock.mockReset();
    vi.mocked(selectAgentId).mockReturnValue('agent-123');
    vi.mocked(selectOrganizationId).mockReturnValue('org-123');
    vi.mocked(selectEnvironment).mockReturnValue('prod');
    vi.mocked(selectSearchApiBaseUrl).mockReturnValue(undefined);
    vi.mocked(selectAccessToken).mockReturnValue('abc');
    vi.mocked(selectDebugAgentSession).mockReturnValue(undefined);
    vi.mocked(constructGenerateHeadAnswerParams).mockReturnValue({
      query: 'hello',
    } as any);
    vi.mocked(createHeadAnswerStrategy).mockReturnValue(exampleStrategy);
    vi.mocked(createAnswerAgent).mockReturnValue(mockAgent);
  });

  const buildRunner = () => createAnswerRunner();

  it('aborts the previous run before starting a new one', async () => {
    const runner = buildRunner();

    await Promise.all([
      runner.run(state, dispatch, navigatorProvider),
      runner.run(state, dispatch, navigatorProvider),
    ]);

    expect(abortRunMock).toHaveBeenCalledTimes(1);
  });

  it('creates the agent using configuration selectors', async () => {
    const runner = buildRunner();

    await runner.run(state, dispatch, navigatorProvider);

    expect(createAnswerAgent).toHaveBeenCalledWith(
      'agent-123',
      'org-123',
      'prod',
      undefined,
      expect.any(Function)
    );
  });

  it('gives the agent a function that renews the access token through the engine', async () => {
    const runner = buildRunner();
    vi.mocked(renewAccessToken).mockResolvedValueOnce('renewed-token');

    await runner.run(state, dispatch, navigatorProvider);
    const renewAgentAccessToken = vi.mocked(createAnswerAgent).mock.calls[0][4]!;

    await expect(renewAgentAccessToken()).resolves.toBe('renewed-token');
    expect(renewAccessToken).toHaveBeenCalledWith(dispatch);
  });

  it('creates the agent with the search API base URL (proxy) when one is configured', async () => {
    vi.mocked(selectSearchApiBaseUrl).mockReturnValue('https://search-proxy.example.com');
    const runner = buildRunner();

    await runner.run(state, dispatch, navigatorProvider);

    expect(selectSearchApiBaseUrl).toHaveBeenCalledWith(state);
    expect(createAnswerAgent).toHaveBeenCalledWith(
      'agent-123',
      'org-123',
      'prod',
      'https://search-proxy.example.com',
      expect.any(Function)
    );
  });

  it('builds the strategy and executes the agent with forwarded props', async () => {
    const runner = buildRunner();

    await runner.run(state, dispatch, navigatorProvider);

    expect(createHeadAnswerStrategy).toHaveBeenCalledWith(dispatch);
    expect(constructGenerateHeadAnswerParams).toHaveBeenCalledWith(state, navigatorContext);
    expect(navigatorProvider).toHaveBeenCalled();
    expect(mockAgent.runAgent).toHaveBeenCalledWith(
      {
        forwardedProps: {
          params: {query: 'hello'},
          accessToken: 'abc',
          recordDebugSession: undefined,
        },
      },
      exampleStrategy
    );
  });

  it('forwards recordDebugSession when enabled', async () => {
    vi.mocked(selectDebugAgentSession).mockReturnValue(true);
    const runner = buildRunner();

    await runner.run(state, dispatch, navigatorProvider);

    expect(mockAgent.runAgent).toHaveBeenCalledWith(
      {
        forwardedProps: {
          params: {query: 'hello'},
          accessToken: 'abc',
          recordDebugSession: true,
        },
      },
      exampleStrategy
    );
  });

  it('exposes an abortRun helper that cancels the active agent', async () => {
    const runner = buildRunner();

    await runner.run(state, dispatch, navigatorProvider);
    runner.abortRun();

    expect(abortRunMock).toHaveBeenCalledTimes(1);
  });

  it('sets isRunning to false on the agent when abortRun is called', async () => {
    const runner = buildRunner();

    await runner.run(state, dispatch, navigatorProvider);
    mockAgent.isRunning = true;
    runner.abortRun();

    expect(mockAgent.isRunning).toBe(false);
  });

  it('dispatches the loading state when a run starts', async () => {
    const runner = buildRunner();

    await runner.run(state, dispatch, navigatorProvider);

    expect(dispatch).toHaveBeenCalledWith(setIsLoading(true));
  });

  it('dispatches an error when the agent fails to start', async () => {
    const runner = buildRunner();
    const error = new Error('Network hiccup');
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    runAgentMock.mockRejectedValueOnce(error);

    await runner.run(state, dispatch, navigatorProvider);

    expect(dispatch).toHaveBeenCalledWith(setIsLoading(true));
    expect(dispatch).toHaveBeenCalledWith(
      updateError({
        message: 'An error occurred while starting the answer generation.',
      })
    );
    expect(consoleSpy).toHaveBeenCalledWith('Error running the answer agent:', error);
    expect(dispatch).toHaveBeenCalledWith(setIsLoading(false));
    consoleSpy.mockRestore();
  });
});
