import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {createAgentFetch} from './agent-fetch.js';

describe('createAgentFetch', () => {
  const url = 'https://my-org.org.coveo.com/api/v1/organizations/my-org/agents/agent-123/follow-up';
  const body = JSON.stringify({q: 'Could you elaborate?'});
  let fetchMock: ReturnType<typeof vi.fn>;
  let renewAccessToken: ReturnType<typeof vi.fn<() => Promise<string | null>>>;

  const buildRequestInit = (): RequestInit => ({
    method: 'POST',
    headers: {
      Authorization: 'Bearer expired-token',
      'Content-Type': 'application/json',
      Accept: 'text/event-stream, application/json',
    },
    body,
    signal: new AbortController().signal,
  });

  const getSentHeaders = (callIndex: number) =>
    new Headers((fetchMock.mock.calls[callIndex][1] as RequestInit).headers);

  beforeEach(() => {
    fetchMock = vi.fn();
    renewAccessToken = vi.fn<() => Promise<string | null>>();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each([200, 403, 500])(
    'returns the response of a request answered with HTTP %i without renewing the token',
    async (status) => {
      const response = new Response(null, {status});
      fetchMock.mockResolvedValueOnce(response);

      const result = await createAgentFetch(renewAccessToken)(url, buildRequestInit());

      expect(result).toBe(response);
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(renewAccessToken).not.toHaveBeenCalled();
    }
  );

  it.each([401, 419])(
    'renews the token and sends the request once more with it when the API answers HTTP %i',
    async (status) => {
      const rejectedResponse = new Response('Expired token', {status});
      const renewedResponse = new Response(null, {status: 200});
      fetchMock.mockResolvedValueOnce(rejectedResponse).mockResolvedValueOnce(renewedResponse);
      renewAccessToken.mockResolvedValueOnce('renewed-token');
      const requestInit = buildRequestInit();

      const result = await createAgentFetch(renewAccessToken)(url, requestInit);

      expect(result).toBe(renewedResponse);
      expect(rejectedResponse.bodyUsed).toBe(true);
      expect(renewAccessToken).toHaveBeenCalledTimes(1);
      expect(fetchMock).toHaveBeenCalledTimes(2);
      expect(fetchMock.mock.calls[1][0]).toBe(url);
      expect(getSentHeaders(1).get('Authorization')).toBe('Bearer renewed-token');
      expect(getSentHeaders(1).get('Content-Type')).toBe('application/json');
      expect(getSentHeaders(1).get('Accept')).toBe('text/event-stream, application/json');
      expect(fetchMock.mock.calls[1][1]).toEqual(
        expect.objectContaining({method: 'POST', body, signal: requestInit.signal})
      );
    }
  );

  it('returns the rejected response, with its body unread, when the token cannot be renewed', async () => {
    const rejectedResponse = new Response('Expired token', {status: 419});
    fetchMock.mockResolvedValueOnce(rejectedResponse);
    renewAccessToken.mockResolvedValueOnce(null);

    const result = await createAgentFetch(renewAccessToken)(url, buildRequestInit());

    expect(result).toBe(rejectedResponse);
    expect(rejectedResponse.bodyUsed).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('sends the request only once more when the API also rejects the renewed token', async () => {
    const secondRejectedResponse = new Response(null, {status: 419});
    fetchMock
      .mockResolvedValueOnce(new Response(null, {status: 419}))
      .mockResolvedValueOnce(secondRejectedResponse);
    renewAccessToken.mockResolvedValue('renewed-token');

    const result = await createAgentFetch(renewAccessToken)(url, buildRequestInit());

    expect(result).toBe(secondRejectedResponse);
    expect(renewAccessToken).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
