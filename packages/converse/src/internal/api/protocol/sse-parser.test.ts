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

  describe('event checks', () => {
    const parse = (payload: Record<string, unknown>) =>
      parseSSEEvent({event: 'message', data: JSON.stringify(payload)});
    const activitySnapshot = {
      type: 'ACTIVITY_SNAPSHOT',
      messageId: 'm1',
      activityType: 'a2ui',
      content: {surfaceId: 's1'},
    };

    it('defaults replace to true on a valid ACTIVITY_SNAPSHOT', () => {
      expect(parse(activitySnapshot)).toEqual({...activitySnapshot, replace: true});
    });

    it.each([
      ['replace is false', {replace: false}],
      ['content is an array', {content: [1]}],
      ['timestamp is a string', {timestamp: '2026-12-16'}],
      ['metadata is not an object', {metadata: 'm'}],
      ['messageId is missing', {messageId: undefined}],
      ['activityType is missing', {activityType: undefined}],
      ['subagentRunId is not a string', {subagentRunId: 5}],
    ])('adds no replace default to an ACTIVITY_SNAPSHOT where %s', (_label, change) => {
      const payload = {...activitySnapshot, ...change};

      expect(parse(payload)).toEqual(JSON.parse(JSON.stringify(payload)));
    });

    it('sets no prototype from a __proto__ key of an ACTIVITY_SNAPSHOT or its metadata', () => {
      const event = parseSSEEvent({
        event: 'message',
        data: JSON.stringify({...activitySnapshot, metadata: {k: 1}})
          .replace('{"k":1}', '{"k":1,"__proto__":{"injected":true}}')
          .replace('{"type"', '{"__proto__":{"injected":true},"type"'),
      }) as unknown as Record<string, Record<string, unknown>>;

      expect(Object.getPrototypeOf(event)).toBe(Object.prototype);
      expect(Object.getPrototypeOf(event.metadata)).toBe(Object.prototype);
      expect(event).not.toHaveProperty('injected');
      expect(event.metadata).not.toHaveProperty('injected');
      expect(event).toMatchObject({replace: true, metadata: {k: 1}});
    });

    it('defaults role to assistant on a TEXT_MESSAGE_START without one', () => {
      expect(parse({type: 'TEXT_MESSAGE_START', messageId: 'm1'})).toEqual({
        type: 'TEXT_MESSAGE_START',
        messageId: 'm1',
        role: 'assistant',
      });
    });

    it.each([
      ['an invalid role', {messageId: 'm1', role: 'robot'}],
      ['no messageId', {}],
      ['a non-string name', {messageId: 'm1', name: 5}],
      ['a non-string subagentRunId', {messageId: 'm1', subagentRunId: 5}],
      ['a string timestamp', {messageId: 'm1', timestamp: 'now'}],
    ])('keeps a TEXT_MESSAGE_START with %s as received', (_label, fields) => {
      const payload = {type: 'TEXT_MESSAGE_START', ...fields};

      expect(parse(payload)).toEqual(payload);
    });

    it.each([
      ['RUN_STARTED', 'runId', {threadId: 't'}],
      ['RUN_STARTED', 'threadId', {runId: 'r'}],
      ['RUN_FINISHED', 'runId', {threadId: 't'}],
      ['RUN_FINISHED', 'threadId', {runId: 'r'}],
    ])('returns a %s without %s as received, numeric turnId included', (type, _missing, ids) => {
      const payload = {type, ...ids, turnId: 7, conversationToken: 3};

      expect(parse(payload)).toEqual(payload);
    });

    it.each([
      ['RUN_STARTED', 'a non-string parentRunId', {parentRunId: 5}],
      ['RUN_STARTED', 'a string timestamp', {timestamp: 'now'}],
      ['RUN_FINISHED', 'a string timestamp', {timestamp: 'now'}],
    ])('returns a %s with %s as received, numeric turnId included', (type, _label, fields) => {
      const payload = {type, threadId: 't', runId: 'r', turnId: 7, ...fields};

      expect(parse(payload)).toEqual(payload);
    });

    it('ignores the parentRunId of a RUN_FINISHED, which AG-UI does not define', () => {
      expect(
        parse({type: 'RUN_FINISHED', threadId: 't', runId: 'r', parentRunId: 5, turnId: 7})
      ).toEqual({type: 'RUN_FINISHED', threadId: 't', runId: 'r', parentRunId: 5});
    });

    it('keeps the string session keys and non-empty turnId of a valid RUN_FINISHED', () => {
      const payload = {
        type: 'RUN_FINISHED',
        threadId: 't',
        runId: 'r',
        turnId: 'turn-1',
        conversationSessionId: 's',
        conversationToken: 'tok',
        result: 1,
      };

      expect(parse(payload)).toEqual(payload);
    });

    it('keeps the session keys of a valid RUN_STARTED and drops a non-string turnId', () => {
      expect(
        parse({
          type: 'RUN_STARTED',
          threadId: 't',
          runId: 'r',
          turnId: 7,
          conversationSessionId: 's',
          conversationToken: 'tok',
        })
      ).toEqual({
        type: 'RUN_STARTED',
        threadId: 't',
        runId: 'r',
        conversationSessionId: 's',
        conversationToken: 'tok',
      });
    });

    it('keeps a non-string session key of a valid RUN_STARTED as received', () => {
      expect(parse({type: 'RUN_STARTED', threadId: 't', runId: 'r', conversationToken: 3})).toEqual(
        {type: 'RUN_STARTED', threadId: 't', runId: 'r', conversationToken: 3}
      );
    });

    it('keeps a valid CUSTOM with all its fields and its untrimmed name', () => {
      const payload = {type: 'CUSTOM', name: ' event ', value: {a: 1}, extra: true};

      expect(parse(payload)).toEqual(payload);
    });

    it.each([
      ['its value', {value: 1, payload: 2}, 1],
      ['its payload', {payload: 2}, 2],
    ])(
      'falls back to name custom and %s on a CUSTOM without a string name',
      (_l, fields, value) => {
        expect(parse({type: 'CUSTOM', name: 3, ...fields})).toEqual({
          type: 'CUSTOM',
          name: 'custom',
          value,
        });
      }
    );

    it('falls back to the record as value on a CUSTOM without name, value or payload', () => {
      const payload = {type: 'CUSTOM', other: 'x'};

      expect(parse(payload)).toEqual({type: 'CUSTOM', name: 'custom', value: payload});
    });

    it('falls back to the trimmed name of a CUSTOM with a non-string subagentRunId', () => {
      expect(parse({type: 'CUSTOM', name: ' event ', value: 1, subagentRunId: 5})).toEqual({
        type: 'CUSTOM',
        name: 'event',
        value: 1,
      });
    });

    it('trims the name of a CUSTOM that fails the base check', () => {
      expect(parse({type: 'CUSTOM', name: ' event ', value: 1, timestamp: 'now'})).toEqual({
        type: 'CUSTOM',
        name: 'event',
        value: 1,
      });
    });

    it.each([
      ['TEXT_MESSAGE_CONTENT', {messageId: 'm1', delta: 'hi'}],
      ['TOOL_CALL_START', {toolCallId: 'c1', toolCallName: 'search'}],
      ['ACTIVITY_SNAPSHOT', {...activitySnapshot, replace: false}],
      ['RUN_STARTED', {threadId: 't', runId: 'r'}],
      ['CUSTOM', {name: 'n', value: 1}],
      ['NOT_AN_AG_UI_EVENT', {anything: 1}],
    ])('keeps the unknown top-level fields of a %s', (type, fields) => {
      expect(parse({...fields, type, timestamp: 1, unknownField: {nested: true}})).toMatchObject({
        type,
        timestamp: 1,
        unknownField: {nested: true},
      });
    });
  });
});
