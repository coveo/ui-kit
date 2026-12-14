import {HttpAgent, type RunAgentInput} from '@ag-ui/client';
import type {PlatformEnvironment} from '../../../../../utils/url-utils.js';
import {createAgentFetch} from '../agent-fetch.js';
import {buildBaseAnswerGenerationUrl} from '../endpoint-url-builder.js';

/**
 * Custom HTTP Agent for follow-up answer requests
 */
export class FollowUpAgent extends HttpAgent {
  protected requestInit(input: RunAgentInput): RequestInit {
    const {q, analytics, conversationId, conversationToken, accessToken} =
      input.forwardedProps || {};

    return {
      method: 'POST',
      headers: {
        ...this.headers,
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        Accept: 'text/event-stream, application/json',
      },
      body: JSON.stringify({
        q,
        analytics,
        conversationId,
        conversationToken,
      }),
      signal: this.abortController.signal,
    };
  }
}

/**
 * @param renewAccessToken - When provided, a request that the API rejects because of its access
 * token is sent once more with the token it resolves.
 */
export const createFollowUpAgent = (
  agentId: string,
  organizationId: string,
  env: PlatformEnvironment,
  apiBaseUrl?: string,
  renewAccessToken?: () => Promise<string | null>
) =>
  new FollowUpAgent({
    url: `${buildBaseAnswerGenerationUrl(agentId, organizationId, env, apiBaseUrl)}/follow-up`,
    ...(renewAccessToken && {fetch: createAgentFetch(renewAccessToken)}),
  });
