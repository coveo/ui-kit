import {describe, it, expect} from 'vitest';
import {parseSSEEvent} from './sse-parser.js';

describe('parseSSEEvent', () => {
  it('parses JSON data into typed event', () => {
    const result = parseSSEEvent({
      event: 'message',
      data: JSON.stringify({
        type: 'TEXT_MESSAGE_CONTENT',
        messageId: 'm1',
        delta: 'hi',
      }),
    });

    expect(result).toEqual({
      type: 'TEXT_MESSAGE_CONTENT',
      messageId: 'm1',
      delta: 'hi',
    });
  });

  it('returns UNKNOWN for non-JSON data', () => {
    const result = parseSSEEvent({event: 'message', data: 'plain text'});

    expect(result).toEqual({
      type: 'UNKNOWN',
      event: 'message',
      payload: 'plain text',
    });
  });

  it('returns UNKNOWN for empty data', () => {
    const result = parseSSEEvent({event: 'message', data: ''});

    expect(result).toEqual({
      type: 'UNKNOWN',
      event: 'message',
      payload: '',
    });
  });

  it('promotes named SSE event without type to typed event', () => {
    const result = parseSSEEvent({
      event: 'turn_started',
      data: JSON.stringify({conversationSessionId: 'abc'}),
    });

    expect(result).toEqual({
      type: 'turn_started',
      conversationSessionId: 'abc',
    });
  });

  it('preserves Gateway session metadata on RUN_STARTED events', () => {
    const result = parseSSEEvent({
      event: 'RUN_STARTED',
      data: JSON.stringify({
        type: 'RUN_STARTED',
        threadId: 'gateway-session-123',
        runId: 'gateway-run-123',
        conversationSessionId: 'gateway-session-123',
        conversationToken: 'gateway-token-abc',
      }),
    });

    expect(result).toMatchObject({
      type: 'RUN_STARTED',
      conversationSessionId: 'gateway-session-123',
      conversationToken: 'gateway-token-abc',
    });
  });

  it('preserves the Gateway turnId on RUN_STARTED events', () => {
    const result = parseSSEEvent({
      event: 'RUN_STARTED',
      data: JSON.stringify({
        type: 'RUN_STARTED',
        threadId: 'gateway-session-123',
        runId: 'gateway-run-123',
        turnId: 'gateway-turn-123',
      }),
    });

    expect(result).toMatchObject({type: 'RUN_STARTED', turnId: 'gateway-turn-123'});
  });

  it.each([
    ['a number', 42],
    ['a blank string', ''],
  ])('drops a Gateway turnId that is %s', (_label, turnId) => {
    const result = parseSSEEvent({
      event: 'RUN_STARTED',
      data: JSON.stringify({type: 'RUN_STARTED', threadId: 's', runId: 'r', turnId}),
    });

    expect(result).toMatchObject({type: 'RUN_STARTED'});
    expect(result).not.toHaveProperty('turnId');
  });

  it('handles CUSTOM event type', () => {
    const result = parseSSEEvent({
      event: 'message',
      data: JSON.stringify({type: 'CUSTOM', name: 'myEvent', value: 42}),
    });

    expect(result).toEqual({type: 'CUSTOM', name: 'myEvent', value: 42});
  });

  it('never throws on malformed JSON', () => {
    const result = parseSSEEvent({event: 'error', data: '{invalid'});

    expect(result.type).toBe('error');
  });

  it('handles object payload without type as UNKNOWN for message event', () => {
    const result = parseSSEEvent({
      event: 'message',
      data: JSON.stringify({foo: 'bar'}),
    });

    expect(result).toEqual({
      type: 'UNKNOWN',
      event: 'message',
      payload: {foo: 'bar'},
    });
  });

  it('promotes commerce_search_api_response named SSE event', () => {
    const payload = {
      responseId: 'abc',
      products: [],
      pagination: {totalEntries: 0},
      facets: [],
    };
    const result = parseSSEEvent({
      event: 'commerce_search_api_response',
      data: JSON.stringify(payload),
    });

    expect(result).toEqual({
      type: 'commerce_search_api_response',
      ...payload,
    });
  });

  it('promotes commerce_search_api_response with queryCorrection', () => {
    const payload = {
      responseId: 'abc',
      products: [],
      pagination: {totalEntries: 0},
      facets: [],
      triggers: [],
      queryCorrection: {corrections: []},
    };
    const result = parseSSEEvent({
      event: 'commerce_search_api_response',
      data: JSON.stringify(payload),
    });

    expect(result).toEqual({
      type: 'commerce_search_api_response',
      ...payload,
    });
  });

  it('promotes search_api_response named SSE event', () => {
    const payload = {results: [], totalCount: 0, facets: []};
    const result = parseSSEEvent({
      event: 'search_api_response',
      data: JSON.stringify(payload),
    });

    expect(result).toEqual({
      type: 'search_api_response',
      ...payload,
    });
  });
});
