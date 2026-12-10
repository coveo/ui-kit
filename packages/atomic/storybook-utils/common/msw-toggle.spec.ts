import {beforeEach, describe, expect, it, type Mock, vi} from 'vitest';
import {
  createMswToggleLoader,
  isMswEnabled,
  MSW_LIVE_TAG,
  type MswToggleContext,
  mswToggleGlobals,
} from './msw-toggle';

const FORCE_REMOUNT = 'forceRemount';
const STORY_FINISHED = 'storyFinished';

type Listener = (event: {storyId?: string}) => void;

function createFakeChannel() {
  const listeners = new Map<string, Set<Listener>>();
  const dispatch = (eventName: string, event: {storyId?: string}) => {
    for (const listener of [...(listeners.get(eventName) ?? [])]) {
      listener(event);
    }
  };
  return {
    on: vi.fn((eventName: string, listener: Listener) => {
      if (!listeners.has(eventName)) {
        listeners.set(eventName, new Set());
      }
      listeners.get(eventName)!.add(listener);
    }),
    off: vi.fn((eventName: string, listener: Listener) => {
      listeners.get(eventName)?.delete(listener);
    }),
    emit: vi.fn((eventName: string, event: {storyId?: string}) => dispatch(eventName, event)),
    dispatch,
    listenerCount(eventName: string) {
      return listeners.get(eventName)?.size ?? 0;
    },
  };
}

const handlers = [{name: 'search handler'}];

function buildContext({
  storyId = 'story-a',
  msw,
  signal = new AbortController().signal,
  viewMode = 'story',
  tags = ['dev', MSW_LIVE_TAG],
}: {
  storyId?: string;
  msw?: 'mocked' | 'live';
  signal?: AbortSignal;
  viewMode?: string;
  tags?: string[];
} = {}): MswToggleContext {
  return {
    id: storyId,
    tags,
    globals: msw === undefined ? {} : {msw},
    parameters: {msw: {handlers}, layout: 'fullscreen'},
    viewMode,
    abortSignal: signal,
  };
}

describe('msw-toggle', () => {
  describe('#isMswEnabled', () => {
    it('should return true when the msw global is unset', () => {
      expect(isMswEnabled({globals: {}, tags: [MSW_LIVE_TAG]})).toBe(true);
    });

    it('should return true when the msw global is mocked', () => {
      expect(isMswEnabled({globals: {msw: 'mocked'}, tags: [MSW_LIVE_TAG]})).toBe(true);
    });

    it('should return false when the msw global is live on a story tagged live-api', () => {
      expect(isMswEnabled({globals: {msw: 'live'}, tags: [MSW_LIVE_TAG]})).toBe(false);
    });

    it('should return true when the msw global is live on a story not tagged live-api', () => {
      expect(isMswEnabled({globals: {msw: 'live'}, tags: ['dev']})).toBe(true);
    });

    it('should return true when the msw global is live on a story without tags', () => {
      expect(isMswEnabled({globals: {msw: 'live'}})).toBe(true);
    });
  });

  describe('#mswToggleGlobals', () => {
    it('should declare nothing when the switch is not available', () => {
      expect(mswToggleGlobals(false)).toEqual({});
    });

    it('should declare a toolbar switch between mocked and live APIs when available', () => {
      const {globalTypes} = mswToggleGlobals(true);

      expect(globalTypes?.msw.toolbar?.items).toEqual([
        {value: 'mocked', title: 'Mocked APIs'},
        {value: 'live', title: 'Live APIs (Example Pages)'},
      ]);
    });

    it('should start mocked when available', () => {
      expect(mswToggleGlobals(true).initialGlobals).toEqual({msw: 'mocked'});
    });
  });

  describe('#createMswToggleLoader', () => {
    let channel: ReturnType<typeof createFakeChannel>;
    let baseLoader: Mock<(context: MswToggleContext & {msw?: unknown}) => Promise<object>>;
    let loader: (context: MswToggleContext) => Promise<unknown>;

    const remounts = () =>
      channel.emit.mock.calls.filter(([eventName]) => eventName === FORCE_REMOUNT);

    beforeEach(() => {
      channel = createFakeChannel();
      baseLoader = vi.fn(async (context: MswToggleContext & {msw?: unknown}) => {
        context.msw = 'worker';
        return {};
      });
      loader = createMswToggleLoader({
        baseLoader,
        channel,
        events: {forceRemount: FORCE_REMOUNT, storyFinished: STORY_FINISHED},
      });
    });

    it('should pass the story handlers to the base loader when the msw global is unset', async () => {
      const context = buildContext();

      await loader(context);

      expect(baseLoader).toHaveBeenCalledWith(context);
    });

    it('should pass the story handlers to the base loader when the msw global is mocked', async () => {
      const context = buildContext({msw: 'mocked'});

      await loader(context);

      expect(baseLoader).toHaveBeenCalledWith(context);
    });

    describe('when the msw global is live', () => {
      it('should pass no handlers to the base loader', async () => {
        await loader(buildContext({msw: 'live'}));

        expect(baseLoader.mock.calls[0][0].parameters).toEqual({
          msw: undefined,
          layout: 'fullscreen',
        });
      });

      it('should not change the story parameters', async () => {
        const context = buildContext({msw: 'live'});

        await loader(context);

        expect(context.parameters).toEqual({msw: {handlers}, layout: 'fullscreen'});
      });

      it('should expose the worker the base loader set on the story context', async () => {
        const context: MswToggleContext & {msw?: unknown} = buildContext({msw: 'live'});

        await loader(context);

        expect(context.msw).toBe('worker');
      });
    });

    describe('when the story is not tagged live-api', () => {
      it('should pass the story handlers to the base loader when the msw global is live', async () => {
        const context = buildContext({msw: 'live', tags: ['dev']});

        await loader(context);

        expect(baseLoader).toHaveBeenCalledWith(context);
      });

      it('should not remount when a re-render changes the msw global', async () => {
        const {signal} = new AbortController();

        await loader(buildContext({msw: 'mocked', signal, tags: ['dev']}));
        await loader(buildContext({msw: 'live', signal, tags: ['dev']}));
        channel.dispatch(STORY_FINISHED, {storyId: 'story-a'});

        expect(remounts()).toHaveLength(0);
      });
    });

    it('should not remount on the first render of a story', async () => {
      await loader(buildContext({msw: 'live'}));
      channel.dispatch(STORY_FINISHED, {storyId: 'story-a'});

      expect(channel.on).not.toHaveBeenCalled();
      expect(remounts()).toHaveLength(0);
    });

    it('should not remount when a re-render keeps the same mode', async () => {
      const {signal} = new AbortController();

      await loader(buildContext({msw: 'mocked', signal}));
      await loader(buildContext({msw: 'mocked', signal}));
      channel.dispatch(STORY_FINISHED, {storyId: 'story-a'});

      expect(remounts()).toHaveLength(0);
    });

    it('should not remount when a new render of the story starts in another mode', async () => {
      await loader(buildContext({msw: 'mocked'}));
      await loader(buildContext({msw: 'live'}));
      channel.dispatch(STORY_FINISHED, {storyId: 'story-a'});

      expect(remounts()).toHaveLength(0);
    });

    it('should not remount a story rendered in docs', async () => {
      const {signal} = new AbortController();

      await loader(buildContext({msw: 'mocked', signal, viewMode: 'docs'}));
      await loader(buildContext({msw: 'live', signal, viewMode: 'docs'}));
      channel.dispatch(STORY_FINISHED, {storyId: 'story-a'});

      expect(channel.on).not.toHaveBeenCalled();
      expect(remounts()).toHaveLength(0);
    });

    it('should not remount when the context has no abort signal', async () => {
      await loader({...buildContext({msw: 'mocked'}), abortSignal: undefined});
      await loader({...buildContext({msw: 'live'}), abortSignal: undefined});

      expect(channel.on).not.toHaveBeenCalled();
    });

    describe('when a re-render changes the mode of the story', () => {
      let controller: AbortController;

      beforeEach(async () => {
        controller = new AbortController();
        await loader(buildContext({msw: 'mocked', signal: controller.signal}));
        await loader(buildContext({msw: 'live', signal: controller.signal}));
      });

      it('should not remount before the re-render finishes', () => {
        expect(remounts()).toHaveLength(0);
      });

      it('should remount the story once the re-render finishes', () => {
        channel.dispatch(STORY_FINISHED, {storyId: 'story-a'});

        expect(remounts()).toEqual([[FORCE_REMOUNT, {storyId: 'story-a'}]]);
      });

      it('should ignore another story finishing', () => {
        channel.dispatch(STORY_FINISHED, {storyId: 'story-b'});

        expect(remounts()).toHaveLength(0);
      });

      it('should stop listening once it remounts', () => {
        channel.dispatch(STORY_FINISHED, {storyId: 'story-a'});
        channel.dispatch(STORY_FINISHED, {storyId: 'story-a'});

        expect(channel.listenerCount(STORY_FINISHED)).toBe(0);
        expect(remounts()).toHaveLength(1);
      });

      it('should not remount again when the remounted story renders', async () => {
        channel.dispatch(STORY_FINISHED, {storyId: 'story-a'});
        controller.abort();
        await loader(buildContext({msw: 'live'}));
        channel.dispatch(STORY_FINISHED, {storyId: 'story-a'});

        expect(remounts()).toHaveLength(1);
      });

      it('should remount once when the mode changes again before the re-render finishes', async () => {
        await loader(buildContext({msw: 'mocked', signal: controller.signal}));
        channel.dispatch(STORY_FINISHED, {storyId: 'story-a'});

        expect(channel.listenerCount(STORY_FINISHED)).toBe(0);
        expect(remounts()).toHaveLength(1);
      });

      it('should not remount when the render was aborted before it finished', () => {
        controller.abort();
        channel.dispatch(STORY_FINISHED, {storyId: 'story-a'});

        expect(channel.listenerCount(STORY_FINISHED)).toBe(0);
        expect(remounts()).toHaveLength(0);
      });
    });
  });
});
