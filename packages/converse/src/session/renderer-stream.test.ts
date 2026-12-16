import {afterEach, describe, expect, it, vi} from 'vitest';
import {
  EMPTY_RENDERER_STREAM,
  appendToRendererStream,
  inRendererProtocol,
} from './renderer-stream.js';

const createSurface = (surfaceId: string) => ({
  version: '1.0',
  createSurface: {
    surfaceId,
    catalogId: 'commerce',
    components: [{id: 'root', component: 'ProductCarousel'}],
    dataModel: {isLoading: true},
  },
});
const deleteSurface = (surfaceId: string) => ({version: '1.0', deleteSurface: {surfaceId}});
const updateDataModel = (surfaceId: string, value: unknown) => ({
  version: '1.0',
  updateDataModel: {surfaceId, path: '/isLoading', value},
});
const updateComponents = (surfaceId: string) => ({
  version: '1.0',
  updateComponents: {surfaceId, components: [{id: 'root', component: 'ProductCarousel'}]},
});

describe('appendToRendererStream', () => {
  afterEach(() => vi.restoreAllMocks());

  it('forwards A2-UI v1.0 messages unchanged, inline components and data model included', () => {
    const messages = [createSurface('s'), updateComponents('s'), updateDataModel('s', false)];

    const stream = appendToRendererStream(EMPTY_RENDERER_STREAM, messages);

    expect(stream.messages).toEqual(messages);
    expect(stream.messages[0]).toBe(messages[0]);
    expect([...stream.liveSurfaceIds]).toEqual(['s']);
  });

  it('forwards a data-model deletion (value: null) as is', () => {
    const deletion = updateDataModel('s', null);

    const stream = appendToRendererStream(EMPTY_RENDERER_STREAM, [createSurface('s'), deletion]);

    expect(stream.messages.at(-1)).toEqual(deletion);
  });

  it('deletes a live surface before a createSurface replaces it', () => {
    const created = appendToRendererStream(EMPTY_RENDERER_STREAM, [createSurface('s')]);

    const replaced = appendToRendererStream(created, [createSurface('s')]);

    expect(replaced.messages).toEqual([createSurface('s'), deleteSurface('s'), createSurface('s')]);
    expect([...replaced.liveSurfaceIds]).toEqual(['s']);
  });

  it('does not delete a surface that was deleted before it is created again', () => {
    const stream = appendToRendererStream(EMPTY_RENDERER_STREAM, [
      createSurface('s'),
      deleteSurface('s'),
      createSurface('s'),
    ]);

    expect(stream.messages).toEqual([createSurface('s'), deleteSurface('s'), createSurface('s')]);
  });

  it('drops an update for a surface that is not live', () => {
    const stream = appendToRendererStream(EMPTY_RENDERER_STREAM, [
      createSurface('s'),
      deleteSurface('s'),
      updateDataModel('s', false),
      updateComponents('s'),
      updateDataModel('never-created', false),
    ]);

    expect(stream.messages).toEqual([createSurface('s'), deleteSurface('s')]);
    expect(stream.liveSurfaceIds.size).toBe(0);
  });

  it('forwards a deleteSurface for a surface it created and already deleted', () => {
    const stream = appendToRendererStream(EMPTY_RENDERER_STREAM, [
      createSurface('s'),
      deleteSurface('s'),
      deleteSurface('s'),
    ]);

    expect(stream.messages).toEqual([createSurface('s'), deleteSurface('s'), deleteSurface('s')]);
  });

  it('drops a deleteSurface for a surface it never created, and warns', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const stream = appendToRendererStream(EMPTY_RENDERER_STREAM, [deleteSurface('never')]);

    expect(stream).toBe(EMPTY_RENDERER_STREAM);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('"never" was never created'));
  });

  it.each([['v1.0'], ['v0.9'], [undefined]])(
    'drops a message whose version is %s, and warns',
    (version) => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

      const stream = appendToRendererStream(EMPTY_RENDERER_STREAM, [
        {...createSurface('s'), version},
      ]);

      expect(stream).toBe(EMPTY_RENDERER_STREAM);
      expect(warn).toHaveBeenCalledTimes(1);
    }
  );

  it('ignores what is not a message', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const stream = appendToRendererStream(EMPTY_RENDERER_STREAM, [null, 'createSurface', []]);

    expect(stream).toBe(EMPTY_RENDERER_STREAM);
    expect(warn.mock.calls).toEqual([
      [expect.stringContaining('it is not an A2-UI message')],
      [expect.stringContaining('it is not an A2-UI message')],
      [expect.stringContaining('it is not an A2-UI message')],
    ]);
  });

  it('drops a message that is not one well-formed operation, and says why', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const stream = appendToRendererStream(EMPTY_RENDERER_STREAM, [
      {version: '1.0'},
      {version: '1.0', createSurface: {catalogId: 'commerce'}},
      {version: '1.0', createSurface: {surfaceId: ''}},
      {...createSurface('s'), updateDataModel: {surfaceId: 's', path: '/isLoading', value: false}},
      {version: 'v1.0', createSurface: {surfaceId: 's'}},
      {...createSurface('s'), actionId: 'a1'},
      null,
    ]);

    expect(stream).toBe(EMPTY_RENDERER_STREAM);
    expect(warn.mock.calls.map(([message]) => message)).toEqual([
      expect.stringContaining('it carries 0 operations instead of exactly one'),
      expect.stringContaining('its createSurface names no surfaceId'),
      expect.stringContaining('its createSurface names no surfaceId'),
      expect.stringContaining('it carries 2 operations instead of exactly one'),
      expect.stringContaining('its version is "v1.0", not "1.0"'),
      expect.stringContaining('its createSurface carries an actionId'),
      expect.stringContaining('it is not an A2-UI message'),
    ]);
  });

  it('forwards a single operation it does not handle, and an actionId beside one', () => {
    const messages = [
      {version: '1.0', callRendererFunction: {callId: 'c1', call: 'openUrl'}},
      {version: '1.0', actionId: 'a1', actionResponse: {surfaceId: 's'}},
    ];

    expect(appendToRendererStream(EMPTY_RENDERER_STREAM, messages).messages).toEqual(messages);
  });

  it('returns the original protocol batch when every message is accepted', () => {
    const messages = [createSurface('s'), updateComponents('s')];
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    expect(inRendererProtocol(messages)).toBe(messages);
    expect(warn).not.toHaveBeenCalled();
  });

  it('returns only accepted messages when a protocol batch contains a rejection', () => {
    const accepted = createSurface('s');
    const rejected = {...createSurface('other'), version: '0.9'};
    const messages = [accepted, rejected];
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const result = inRendererProtocol(messages);

    expect(result).toEqual([accepted]);
    expect(result).not.toBe(messages);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('rejects a malformed renderer operation before the session applies it', () => {
    const malformed = {
      ...createSurface('s'),
      updateDataModel: {surfaceId: 's', path: '/isLoading', value: false},
    };
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    expect(inRendererProtocol([malformed])).toEqual([]);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('it carries 2 operations'));
  });

  it('returns the same stream when nothing is appended', () => {
    const stream = appendToRendererStream(EMPTY_RENDERER_STREAM, [createSurface('s')]);

    expect(appendToRendererStream(stream, [updateDataModel('other', true)])).toBe(stream);
  });
});
