import {describe, expect, it} from 'vitest';
import {
  EMPTY_RENDERER_STREAM,
  appendToRendererStream,
  toRendererMessages,
} from './renderer-stream.js';

const create = (surfaceId: string) => ({version: '1.0', createSurface: {surfaceId}});
const remove = (surfaceId: string) => ({version: '1.0', deleteSurface: {surfaceId}});
const write = (surfaceId: string) => ({
  version: '1.0',
  updateDataModel: {surfaceId, path: '/state', value: {}},
});

describe('toRendererMessages', () => {
  it('keeps 1.0 messages as they arrived, in order', () => {
    const messages = [create('a'), write('a'), remove('a')];

    const result = toRendererMessages(messages);

    expect(result).toEqual(messages);
    expect(result[0]).toBe(messages[0]);
  });

  it('drops values that are not objects and messages of another version', () => {
    expect(
      toRendererMessages([
        null,
        'x',
        [create('a')],
        {version: 'v1.0', createSurface: {surfaceId: 'a'}},
        {version: 'v0.9', createSurface: {surfaceId: 'a'}},
        create('b'),
      ])
    ).toEqual([create('b')]);
  });
});

describe('appendToRendererStream', () => {
  it('only grows: earlier messages stay as they were', () => {
    const first = appendToRendererStream(EMPTY_RENDERER_STREAM, [create('a')]);
    const second = appendToRendererStream(first, [write('a'), create('b')]);

    expect(second.messages.slice(0, first.messages.length)).toEqual(first.messages);
    expect(second.messages).toEqual([create('a'), write('a'), create('b')]);
  });

  it('appends messages as the producer sent them, its deletes before a re-create included', () => {
    const messages = [create('a'), remove('a'), create('a'), remove('unknown'), write('a')];

    const stream = appendToRendererStream(EMPTY_RENDERER_STREAM, messages);

    expect(stream.messages).toEqual(messages);
  });

  it('tracks the surfaces live at the end of the stream', () => {
    const stream = appendToRendererStream(EMPTY_RENDERER_STREAM, [
      create('a'),
      create('b'),
      remove('a'),
      remove('unknown'),
    ]);

    expect([...stream.liveSurfaceIds]).toEqual(['b']);
  });

  it('keeps the same stream when nothing is appended', () => {
    const stream = appendToRendererStream(EMPTY_RENDERER_STREAM, [create('a')]);

    expect(appendToRendererStream(stream, [])).toBe(stream);
  });
});
