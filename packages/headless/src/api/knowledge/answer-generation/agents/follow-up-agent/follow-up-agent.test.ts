/* oxlint-disable @typescript-eslint/no-explicit-any -- unit test */

import type {RunAgentInput} from '@ag-ui/client';
import {describe, expect, it} from 'vitest';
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
});
