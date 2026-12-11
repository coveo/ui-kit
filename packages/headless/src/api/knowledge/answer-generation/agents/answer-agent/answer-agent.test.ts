/* oxlint-disable @typescript-eslint/no-explicit-any -- unit test */

import type {RunAgentInput} from '@ag-ui/client';
import {afterEach, describe, expect, it, vi} from 'vitest';
import {AnswerAgent, createAnswerAgent} from './answer-agent.js';

describe('AnswerAgent', () => {
  const buildRequest = (forwardedProps: RunAgentInput['forwardedProps']) => {
    const agent = new AnswerAgent({url: 'https://example.com/answer'});

    return (agent as any).requestInit({forwardedProps});
  };

  it('includes recordDebugSession when forwarded', () => {
    const request = buildRequest({
      params: {query: 'hello'},
      accessToken: 'token',
      recordDebugSession: true,
    });

    expect(JSON.parse(request.body as string)).toEqual({
      query: 'hello',
      recordDebugSession: true,
    });
  });

  it('omits recordDebugSession when not forwarded', () => {
    const request = buildRequest({
      params: {query: 'hello'},
      accessToken: 'token',
    });

    expect(JSON.parse(request.body as string)).toEqual({
      query: 'hello',
    });
  });

  it('preserves context in the answer request body', () => {
    const request = buildRequest({
      params: {
        query: 'hello',
        context: {userRole: 'admin', locale: ['en', 'fr']},
      },
      accessToken: 'token',
    });

    expect(JSON.parse(request.body as string)).toEqual({
      query: 'hello',
      context: {userRole: 'admin', locale: ['en', 'fr']},
    });
  });
});

describe('createAnswerAgent', () => {
  it('targets the answer endpoint of the organization when no API base URL is provided', () => {
    const agent = createAnswerAgent('agent-123', 'my-org', 'prod');

    expect(agent.url).toBe(
      'https://my-org.org.coveo.com/api/v1/organizations/my-org/agents/agent-123/answer'
    );
  });

  it('targets the answer endpoint through the API base URL (proxy) when one is provided', () => {
    const agent = createAnswerAgent(
      'agent-123',
      'my-org',
      'prod',
      'https://search-proxy.example.com'
    );

    expect(agent.url).toBe(
      'https://search-proxy.example.com/api/v1/organizations/my-org/agents/agent-123/answer'
    );
  });

  describe('when the API rejects the access token', () => {
    const fetchMock = vi.fn();

    const sendRejectedRequest = async (renewAccessToken?: () => Promise<string | null>) => {
      vi.stubGlobal('fetch', fetchMock);
      fetchMock
        .mockResolvedValueOnce(new Response(null, {status: 419}))
        .mockResolvedValueOnce(new Response(null, {status: 200}));
      const agent = createAnswerAgent('agent-123', 'my-org', 'prod', undefined, renewAccessToken);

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
