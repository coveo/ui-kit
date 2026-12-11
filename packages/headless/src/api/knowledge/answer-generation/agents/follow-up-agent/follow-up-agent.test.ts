/* oxlint-disable @typescript-eslint/no-explicit-any -- unit test */

import type {RunAgentInput} from '@ag-ui/client';
import {afterEach, describe, expect, it, vi} from 'vitest';
import {createFollowUpAgent, FollowUpAgent} from './follow-up-agent.js';

describe('FollowUpAgent', () => {
  const buildRequest = (forwardedProps: RunAgentInput['forwardedProps']) => {
    const agent = new FollowUpAgent({url: 'https://example.com/follow-up'});

    return (agent as any).requestInit({forwardedProps});
  };

  it('sends the forwarded access token as a bearer token', () => {
    const request = buildRequest({q: 'hello', accessToken: 'token'});

    expect(request.headers.Authorization).toBe('Bearer token');
  });

  it('sends the question, analytics and conversation in the request body', () => {
    const request = buildRequest({
      q: 'hello',
      analytics: {clientId: 'client-id'},
      conversationId: 'conversation-id',
      conversationToken: 'conversation-token',
      accessToken: 'token',
    });

    expect(JSON.parse(request.body as string)).toEqual({
      q: 'hello',
      analytics: {clientId: 'client-id'},
      conversationId: 'conversation-id',
      conversationToken: 'conversation-token',
    });
  });
});

describe('createFollowUpAgent', () => {
  it('targets the follow-up endpoint of the organization when no API base URL is provided', () => {
    const agent = createFollowUpAgent('agent-123', 'my-org', 'prod');

    expect(agent.url).toBe(
      'https://my-org.org.coveo.com/api/v1/organizations/my-org/agents/agent-123/follow-up'
    );
  });

  it('targets the follow-up endpoint through the API base URL (proxy) when one is provided', () => {
    const agent = createFollowUpAgent(
      'agent-123',
      'my-org',
      'prod',
      'https://search-proxy.example.com'
    );

    expect(agent.url).toBe(
      'https://search-proxy.example.com/api/v1/organizations/my-org/agents/agent-123/follow-up'
    );
  });

  describe('when the API rejects the access token', () => {
    const fetchMock = vi.fn();

    const sendRejectedRequest = async (renewAccessToken?: () => Promise<string | null>) => {
      vi.stubGlobal('fetch', fetchMock);
      fetchMock
        .mockResolvedValueOnce(new Response(null, {status: 419}))
        .mockResolvedValueOnce(new Response(null, {status: 200}));
      const agent = createFollowUpAgent('agent-123', 'my-org', 'prod', undefined, renewAccessToken);

      return agent.fetch(agent.url, {headers: {Authorization: 'Bearer expired-token'}});
    };

    afterEach(() => {
      fetchMock.mockReset();
      vi.unstubAllGlobals();
    });

    it('renews the token and sends the request once more with it when a renew function is provided', async () => {
      const renewAccessToken = vi.fn().mockResolvedValue('renewed-token');

      const response = await sendRejectedRequest(renewAccessToken);

      expect(response.status).toBe(200);
      expect(renewAccessToken).toHaveBeenCalledTimes(1);
      expect(new Headers(fetchMock.mock.calls[1][1].headers).get('Authorization')).toBe(
        'Bearer renewed-token'
      );
    });

    it('returns the rejected response when no renew function is provided', async () => {
      const response = await sendRejectedRequest();

      expect(response.status).toBe(419);
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });
  });
});
