import {afterEach, beforeEach, describe, expect, it, vi, type MockedFunction} from 'vitest';
import {createUnifiedEndpointClient} from './unified-endpoint-client.js';
import type {CommerceRequestModel} from './unified-endpoint-types.js';

describe('UnifiedEndpointClient', () => {
  let client: ReturnType<typeof createUnifiedEndpointClient>;
  let mockedFetch: MockedFunction<typeof fetch>;

  const request: CommerceRequestModel = {
    agentConfigurationId: 'agent-configuration-id',
    trackingId: 'tracking-id',
    language: 'en',
    country: 'US',
    currency: 'USD',
    clientId: 'client-id',
    message: 'Hello',
    action: null,
    conversationSessionId: 'session-1',
    conversationToken: 'token-1',
    a2uiRendererCapabilities: {'1.0': {supportedCatalogIds: ['catalog-1']}},
    context: {
      view: {url: 'https://example.com/products', referrer: 'https://example.com'},
      user: {userAgent: 'Mozilla/5.0'},
      capture: true,
      cart: [],
      source: [],
      custom: {},
    },
    pinnedProducts: [],
  };

  // Several tests replace `Response.prototype.body`; a later rejection must read its own body.
  const responseBody = Object.getOwnPropertyDescriptor(Response.prototype, 'body')!;

  beforeEach(() => {
    client = createUnifiedEndpointClient();
    mockedFetch = vi.fn();
    vi.stubGlobal('fetch', mockedFetch);
  });

  afterEach(() => {
    vi.useRealTimers();
    Object.defineProperty(Response.prototype, 'body', responseBody);
  });

  it('returns configuration error when accessToken is missing', async () => {
    const response = await client.call(request, {organizationId: 'test-org'});

    expect(response.success).toBe(false);
    if (response.success) {
      throw new Error('Expected unified endpoint call to fail');
    }
    expect(response.error).toContain('Access token is not set');
    expect(response.unsent).toBe(true);
    expect(mockedFetch).not.toHaveBeenCalled();
  });

  it('sends POST with correct URL, headers, and body', async () => {
    const stream = new ReadableStream<Uint8Array>();
    mockedFetch.mockResolvedValue(
      new Response(null, {
        status: 200,
      })
    );

    Object.defineProperty(Response.prototype, 'body', {
      configurable: true,
      get: () => stream,
    });

    const response = await client.call(request, {
      organizationId: 'test-org-id',
      accessToken: 'test-token',
    });

    expect(response.success).toBe(true);
    if (!response.success) {
      throw new Error('Expected success response');
    }

    expect(response.data.stream).toBe(stream);
    expect(mockedFetch).toHaveBeenCalledWith(
      'https://test-org-id.org.coveo.com/api/preview/organizations/test-org-id/converse',
      {
        method: 'POST',
        signal: undefined,
        body: JSON.stringify(request),
        headers: {
          'Content-Type': 'application/json',
          Accept: 'text/event-stream, application/json;q=0.9',
          Authorization: 'Bearer test-token',
        },
      }
    );
  });

  it('accepts both an event stream and JSON so a gateway rejection keeps its status and errorCode', async () => {
    mockedFetch.mockResolvedValue(
      new Response(JSON.stringify({errorCode: 'PRECONDITION_FAILED', message: 'Rejected'}), {
        status: 412,
        headers: {'Content-Type': 'application/json'},
      })
    );

    const response = await client.call(request, {
      organizationId: 'test-org-id',
      accessToken: 'test-token',
    });

    const [, options] = mockedFetch.mock.calls[0];
    expect(options?.headers).toHaveProperty('Accept', 'text/event-stream, application/json;q=0.9');
    expect(response).toMatchObject({
      success: false,
      error: 'HTTP 412: ',
      status: 412,
      errorCode: 'PRECONDITION_FAILED',
    });
  });

  it.each([
    [503, 'Server error: The Coveo platform is experiencing issues. Please try again later.'],
    [419, 'HTTP 419: '],
  ])('cancels a %i body that stalls, and fails without its errorCode', async (status, error) => {
    vi.useFakeTimers({toFake: ['setTimeout', 'clearTimeout']});
    const cancel = vi.fn();
    const body = new ReadableStream<Uint8Array>({
      start: (controller) => controller.enqueue(new TextEncoder().encode('{"errorCode":"AGENT:')),
      cancel,
    });
    mockedFetch.mockResolvedValue(new Response(body, {status}));

    const call = client.call(request, {organizationId: 'test-org-id', accessToken: 'test-token'});
    await vi.advanceTimersByTimeAsync(2_000);

    const response = await call;
    expect(response).toMatchObject({success: false, error, status});
    expect(response).not.toHaveProperty('errorCode');
    expect(cancel).toHaveBeenCalled();
  });

  it('keeps the status of a rejection whose body is already locked', async () => {
    const rejection = new Response(JSON.stringify({errorCode: 'AGENT:UNAVAILABLE'}), {status: 503});
    rejection.body!.getReader();
    mockedFetch.mockResolvedValue(rejection);

    const response = await client.call(request, {
      organizationId: 'test-org-id',
      accessToken: 'test-token',
    });

    expect(response).toMatchObject({success: false, status: 503, transient: true});
    expect(response).not.toHaveProperty('errorCode');
  });

  it('does not send temporary AgentCore runtime override headers', async () => {
    const stream = new ReadableStream<Uint8Array>();
    mockedFetch.mockResolvedValue(
      new Response(null, {
        status: 200,
      })
    );

    Object.defineProperty(Response.prototype, 'body', {
      configurable: true,
      get: () => stream,
    });

    await client.call(request, {
      organizationId: 'test-org-id',
      accessToken: 'test-token',
    });

    const [, options] = mockedFetch.mock.calls[0];
    expect(options?.headers).not.toHaveProperty('x-coveo-agent-runtime-name');
    expect(options?.headers).not.toHaveProperty('x-coveo-agent-runtime-qualifier');
  });

  it('POSTs to the provided endpoint verbatim without appending the fixed path', async () => {
    const stream = new ReadableStream<Uint8Array>();
    mockedFetch.mockResolvedValue(
      new Response(null, {
        status: 200,
      })
    );

    Object.defineProperty(Response.prototype, 'body', {
      configurable: true,
      get: () => stream,
    });

    const endpoint = 'https://proxy.example.com/some/custom/converse/path';

    await client.call(
      request,
      {
        organizationId: 'test-org-id',
        accessToken: 'test-token',
        endpoint,
      },
      {signal: new AbortController().signal}
    );

    const [calledUrl] = mockedFetch.mock.calls[0];
    expect(calledUrl).toBe(endpoint);
  });

  it('POSTs to the provided endpoint verbatim even when it lacks a path or ends unusually', async () => {
    const stream = new ReadableStream<Uint8Array>();
    mockedFetch.mockResolvedValue(
      new Response(null, {
        status: 200,
      })
    );

    Object.defineProperty(Response.prototype, 'body', {
      configurable: true,
      get: () => stream,
    });

    const endpoint = 'https://custom.platform.coveo.com';

    await client.call(request, {
      organizationId: 'test-org-id',
      accessToken: 'test-token',
      endpoint,
    });

    const [calledUrl] = mockedFetch.mock.calls[0];
    expect(calledUrl).toBe(endpoint);
    expect(calledUrl).not.toContain('/api/preview/organizations');
    expect(calledUrl).not.toContain('?');
  });

  it('derives the org host and fixed converse path when endpoint is absent', async () => {
    const stream = new ReadableStream<Uint8Array>();
    mockedFetch.mockResolvedValue(
      new Response(null, {
        status: 200,
      })
    );

    Object.defineProperty(Response.prototype, 'body', {
      configurable: true,
      get: () => stream,
    });

    await client.call(request, {
      organizationId: 'test-org-id',
      accessToken: 'test-token',
    });

    const [calledUrl] = mockedFetch.mock.calls[0];
    expect(calledUrl).toBe(
      'https://test-org-id.org.coveo.com/api/preview/organizations/test-org-id/converse'
    );
  });

  it.each([
    ['prod', 'https://test-org-id.org.coveo.com'],
    ['dev', 'https://test-org-id.orgdev.coveo.com'],
    ['stg', 'https://test-org-id.orgstg.coveo.com'],
    ['hipaa', 'https://test-org-id.orghipaa.coveo.com'],
  ] as const)('derives the org host of the %s environment', async (environment, host) => {
    mockedFetch.mockResolvedValue(new Response(new ReadableStream(), {status: 200}));

    await client.call(request, {
      organizationId: 'test-org-id',
      environment,
      accessToken: 'test-token',
    });

    const [calledUrl] = mockedFetch.mock.calls[0];
    expect(calledUrl).toBe(`${host}/api/preview/organizations/test-org-id/converse`);
  });

  it('sends the request to endpoint, whatever the environment', async () => {
    mockedFetch.mockResolvedValue(new Response(new ReadableStream(), {status: 200}));
    const endpoint = 'https://custom.platform.coveo.com/converse';

    await client.call(request, {
      organizationId: 'test-org-id',
      environment: 'dev',
      accessToken: 'test-token',
      endpoint,
    });

    const [calledUrl] = mockedFetch.mock.calls[0];
    expect(calledUrl).toBe(endpoint);
  });

  it('fails without a network call when endpoint is absent and organizationId is missing', async () => {
    const response = await client.call(request, {accessToken: 'test-token'});

    expect(response.success).toBe(false);
    if (response.success) {
      throw new Error('Expected unified endpoint call to fail');
    }
    expect(response.error).toContain('Organization ID is not set');
    expect(response.unsent).toBe(true);
    expect(mockedFetch).not.toHaveBeenCalled();
  });

  it('fails without a network call when endpoint is absent and organizationId is empty', async () => {
    const response = await client.call(request, {
      organizationId: '',
      accessToken: 'test-token',
    });

    expect(response.success).toBe(false);
    if (response.success) {
      throw new Error('Expected unified endpoint call to fail');
    }
    expect(response.error).toContain('Organization ID is not set');
    expect(response.unsent).toBe(true);
    expect(mockedFetch).not.toHaveBeenCalled();
  });

  it('returns success with stream on 2xx response', async () => {
    const stream = new ReadableStream<Uint8Array>();
    mockedFetch.mockResolvedValue(
      new Response(null, {
        status: 200,
      })
    );

    Object.defineProperty(Response.prototype, 'body', {
      configurable: true,
      get: () => stream,
    });

    const response = await client.call(request, {
      organizationId: 'test-org-id',
      accessToken: 'test-token',
    });

    expect(response.success).toBe(true);
    if (!response.success) {
      throw new Error('Expected success response');
    }
    expect(response.data.stream).toBe(stream);
  });

  it('returns failure on null response body', async () => {
    mockedFetch.mockResolvedValue(
      new Response(null, {
        status: 200,
      })
    );

    Object.defineProperty(Response.prototype, 'body', {
      configurable: true,
      get: () => null,
    });

    const response = await client.call(request, {
      organizationId: 'test-org-id',
      accessToken: 'test-token',
    });

    expect(response).toEqual({
      success: false,
      error: 'Unified endpoint request failed: empty stream response body.',
    });
  });

  it('transforms HTTP error responses into failures', async () => {
    mockedFetch.mockResolvedValue(new Response(null, {status: 401}));

    const response = await client.call(request, {
      organizationId: 'test-org-id',
      accessToken: 'test-token',
    });

    expect(response.success).toBe(false);
    if (response.success) {
      throw new Error('Expected unified endpoint call to fail');
    }

    expect(response.error).toContain('Authentication failed');
    expect(response.status).toBe(401);
    expect(response.unsent).toBeUndefined();
  });

  describe('409 Conflict', () => {
    const callFailing = async (response: Response) => {
      mockedFetch.mockResolvedValue(response);
      const result = await client.call(request, {
        organizationId: 'test-org-id',
        accessToken: 'test-token',
      });
      if (result.success) {
        throw new Error('Expected unified endpoint call to fail');
      }
      return result;
    };

    const gatewayError = {
      errorCode: 'AGENT:ACTION_IN_FLIGHT',
      message: 'Another turn is in progress for this session.',
      requestId: 'request-1',
      documentationUrl: 'https://docs.coveo.com/en/errors/agent/action_in_flight',
    };

    const conflictBody = (body: unknown) =>
      typeof body === 'string' ? body : JSON.stringify(body);

    it('reads an AGENT:ACTION_IN_FLIGHT conflict and its in-flight sequence', async () => {
      const result = await callFailing(
        new Response(conflictBody({...gatewayError, inFlightSequence: 7}), {status: 409})
      );

      expect(result.error).toBe(
        'Conflict: Another request is still being processed for this session.'
      );
      expect(result.conflict).toEqual({inFlightSequence: 7});
      expect(result.status).toBe(409);
      expect(result.errorCode).toBe('AGENT:ACTION_IN_FLIGHT');
    });

    it('reads a conflict without an in-flight sequence', async () => {
      const result = await callFailing(new Response(conflictBody(gatewayError), {status: 409}));

      expect(result.conflict).toEqual({});
    });

    it.each([
      ['no body', null, undefined],
      ['a non-JSON body', 'busy', undefined],
      [
        'another error code',
        conflictBody({...gatewayError, errorCode: 'AGENT:VERSION_MISMATCH'}),
        'AGENT:VERSION_MISMATCH',
      ],
      ['the code in another field', conflictBody({code: 'AGENT:ACTION_IN_FLIGHT'}), undefined],
      ['a non-string error code', conflictBody({errorCode: 409}), undefined],
      ['an empty error code', conflictBody({errorCode: ''}), undefined],
    ])('is not an in-flight conflict with %s', async (_label, body, errorCode) => {
      const result = await callFailing(new Response(body, {status: 409}));

      expect(result.error).toBe('Conflict: The request conflicts with the current session state.');
      expect(result.conflict).toBeUndefined();
      expect(result.status).toBe(409);
      expect(result.errorCode).toBe(errorCode);
    });

    it('is never read from another status', async () => {
      const result = await callFailing(new Response(conflictBody(gatewayError), {status: 503}));

      expect(result.conflict).toBeUndefined();
    });
  });

  describe('400 AGENT:CATALOG_NOT_SUPPORTED', () => {
    const callFailing = async (response: Response) => {
      mockedFetch.mockResolvedValue(response);
      const result = await client.call(request, {
        organizationId: 'test-org-id',
        accessToken: 'test-token',
      });
      if (result.success) {
        throw new Error('Expected unified endpoint call to fail');
      }
      return result;
    };

    const gatewayError = {
      errorCode: 'AGENT:CATALOG_NOT_SUPPORTED',
      message: 'Schema version not supported. This service serves schema versions up to 1.3.',
      requestId: 'request-1',
    };

    it("reports the refused catalog ID with the endpoint's message", async () => {
      const result = await callFailing(new Response(JSON.stringify(gatewayError), {status: 400}));

      expect(result.error).toBe(
        'Catalog not supported: the endpoint refused the declared catalogId. Schema version not supported. This service serves schema versions up to 1.3.'
      );
      expect(result.status).toBe(400);
      expect(result.errorCode).toBe('AGENT:CATALOG_NOT_SUPPORTED');
      expect(result.transient).toBeUndefined();
    });

    it.each([
      ['no body', null, undefined],
      ['a non-JSON body', 'bad', undefined],
      [
        'another error code',
        JSON.stringify({...gatewayError, errorCode: 'INVALID_PARAMETER'}),
        'INVALID_PARAMETER',
      ],
    ])('is a plain bad request with %s', async (_label, body, errorCode) => {
      const result = await callFailing(new Response(body, {status: 400}));

      expect(result.error).toContain('Bad request');
      expect(result.errorCode).toBe(errorCode);
    });
  });

  it('transforms thrown errors into failures', async () => {
    mockedFetch.mockRejectedValue(new Error('network down'));

    const response = await client.call(request, {
      organizationId: 'test-org-id',
      accessToken: 'test-token',
    });

    expect(response).toEqual({
      success: false,
      error: 'network down',
      transient: true,
    });
  });

  /** Makes the mocked `fetch` reject a malformed URL or header as the real one does. */
  const rejectLikeFetch = () =>
    mockedFetch.mockImplementation(async (input, init) => {
      new Request(input, init);
      return new Response(null, {status: 200});
    });

  it.each([
    [
      'a request it cannot build',
      () =>
        client.call({...request, custom: {big: 1n}} as never, {
          organizationId: 'test-org-id',
          accessToken: 'test-token',
        }),
    ],
    [
      'a malformed endpoint',
      () => {
        rejectLikeFetch();
        return client.call(request, {
          organizationId: 'test-org-id',
          accessToken: 'test-token',
          endpoint: 'http://[',
        });
      },
    ],
    [
      'an access token that is not a valid header value',
      () => {
        rejectLikeFetch();
        return client.call(request, {
          organizationId: 'test-org-id',
          accessToken: 'token\nwith-newline',
        });
      },
    ],
    [
      'a fetch aborted with its own reason',
      () => {
        const controller = new AbortController();
        const reason = new Error('cancelled');
        controller.abort(reason);
        mockedFetch.mockRejectedValue(reason);
        return client.call(
          request,
          {organizationId: 'test-org-id', accessToken: 'test-token'},
          {signal: controller.signal}
        );
      },
    ],
    [
      'an aborted fetch',
      () => {
        mockedFetch.mockRejectedValue(new DOMException('The operation was aborted.', 'AbortError'));
        return client.call(request, {organizationId: 'test-org-id', accessToken: 'test-token'});
      },
    ],
  ])('does not report %s as transient', async (_label, call) => {
    const response = await call();

    expect(response).toMatchObject({success: false});
    expect(response).not.toHaveProperty('transient');
  });

  describe('transient failures', () => {
    const callFailing = async (response: Response) => {
      mockedFetch.mockResolvedValue(response);
      const result = await client.call(request, {
        organizationId: 'test-org-id',
        accessToken: 'test-token',
      });
      if (result.success) {
        throw new Error('Expected unified endpoint call to fail');
      }
      return result;
    };

    it.each([
      [429, true],
      [502, true],
      [503, true],
      [504, true],
      [400, undefined],
      [401, undefined],
      [403, undefined],
      [404, undefined],
      [409, undefined],
      [500, undefined],
    ])('reads a %i as transient: %s', async (status, transient) => {
      const result = await callFailing(new Response(null, {status}));

      expect(result.transient).toBe(transient);
    });
  });

  it('forwards AbortSignal to fetch', async () => {
    const stream = new ReadableStream<Uint8Array>();
    mockedFetch.mockResolvedValue(
      new Response(null, {
        status: 200,
      })
    );

    Object.defineProperty(Response.prototype, 'body', {
      configurable: true,
      get: () => stream,
    });

    const controller = new AbortController();

    await client.call(
      request,
      {
        organizationId: 'test-org-id',
        accessToken: 'test-token',
      },
      {signal: controller.signal}
    );

    expect(mockedFetch).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        signal: controller.signal,
      })
    );
  });

  it('sends with keepalive only when asked, so the request outlives the page', async () => {
    mockedFetch.mockResolvedValue(new Response('', {status: 200}));
    const configuration = {organizationId: 'test-org-id', accessToken: 'test-token'};

    await client.call(request, configuration, {keepalive: true});
    await client.call(request, configuration);

    expect(mockedFetch.mock.calls[0][1]).toMatchObject({keepalive: true});
    expect(mockedFetch.mock.calls[1][1]).not.toHaveProperty('keepalive');
  });

  it('calls fetch before it returns, with nothing awaited first', () => {
    mockedFetch.mockResolvedValue(new Response('', {status: 200}));

    void client.call(
      request,
      {organizationId: 'test-org-id', accessToken: 'test-token'},
      {keepalive: true}
    );

    expect(mockedFetch).toHaveBeenCalledTimes(1);
  });
});
