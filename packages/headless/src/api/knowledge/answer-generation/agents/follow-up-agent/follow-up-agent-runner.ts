import type {Dispatch} from '@reduxjs/toolkit';
import type {NavigatorContext} from '../../../../../app/navigator-context-provider.js';
import {renewAccessToken} from '../../../../../app/renew-access-token-middleware.js';
import {fromAnalyticsStateToAnalyticsParams} from '../../../../../features/configuration/analytics-params.js';
import {
  selectAccessToken,
  selectEnvironment,
  selectOrganizationId,
  selectSearchApiBaseUrl,
} from '../../../../../features/configuration/configuration-selectors.js';
import {
  activeFollowUpStartFailed,
  createFollowUpAnswer,
} from '../../../../../features/follow-up-answers/follow-up-answers-actions.js';
import type {ConfigurationSection} from '../../../../../state/state-sections.js';
import {createFollowUpAgent, type FollowUpAgent} from './follow-up-agent.js';
import {createFollowUpStrategy} from './follow-up-answer-strategy.js';

export interface FollowUpRunParams {
  question: string;
  conversationId: string;
  conversationToken: string;
}

/**
 * Creates a FollowUpRunner responsible for executing and managing
 * the lifecycle of a FollowUpAgent for the given agent ID.
 *
 * Each run resolves the endpoint, organization, environment and access token
 * from the state it receives, so it follows configuration and token updates.
 * When the API rejects the access token, the agent renews it through the engine
 * and sends the follow-up request once more.
 * The runner ensures that only one agent runs at a time.
 * If a new run is triggered, any currently running agent is aborted.
 */
export const createFollowUpRunner = (agentId: string) => {
  let currentAgent: FollowUpAgent | undefined;

  const abortRun = () => {
    if (currentAgent) {
      currentAgent.isRunning = false;
      currentAgent.abortRun();
    }
    currentAgent = undefined;
  };

  const run = async (
    {question, conversationId, conversationToken}: FollowUpRunParams,
    state: ConfigurationSection,
    dispatch: Dispatch,
    getNavigatorContext: () => NavigatorContext
  ) => {
    abortRun();
    dispatch(createFollowUpAnswer({question}));

    const strategy = createFollowUpStrategy(dispatch);
    const analyticsParams = fromAnalyticsStateToAnalyticsParams(
      state.configuration.analytics,
      getNavigatorContext()
    );
    try {
      const agent = createFollowUpAgent(
        agentId,
        selectOrganizationId(state),
        selectEnvironment(state),
        selectSearchApiBaseUrl(state),
        () => renewAccessToken(dispatch)
      );
      currentAgent = agent;

      await agent.runAgent(
        {
          forwardedProps: {
            q: question,
            analytics: analyticsParams.analytics,
            conversationId,
            conversationToken,
            accessToken: selectAccessToken(state),
          },
        },
        strategy
      );
    } catch (error) {
      dispatch(
        activeFollowUpStartFailed({
          message: 'An error occurred while starting the follow-up answer generation.',
        })
      );
      console.error('Error running the follow-up agent:', error);
    }
  };

  return {
    run,
    abortRun,
  };
};
