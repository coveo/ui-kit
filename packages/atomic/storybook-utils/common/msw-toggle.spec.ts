import {beforeEach, describe, expect, it, type Mock, vi} from 'vitest';
import {createMswToggleLoader, isMswEnabled, type MswToggleContext} from './msw-toggle';

const FORCE_REMOUNT = 'forceRemount';
const STORY_FINISHED = 'storyFinished';

type Listener = (event: {storyId?: string}) => void;

function createFakeChannel() {
  const listeners = new Map<string, Set<Listener>>();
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
    emit: vi.fn(),
    dispatch(eventName: string, event: {storyId?: string}) {
      for (const listener of [...(listeners.get(eventName) ?? [])]) {
        listener(event);
      }
    },
    listenerCount(eventName: string) {
      return listeners.get(eventName)?.size ?? 0;
    },
  };
}

const handlers = [{name: 'search handler'}];

function buildContext(storyId: string, msw?: 'mocked' | 'live'): MswToggleContext {
  return {
    id: storyId,
    globals: msw === undefined ? {} : {msw},
    parameters: {msw: {handlers}, layout: 'fullscreen'},
  };
}

describe('msw-toggle', () => {
  describe('#isMswEnabled', () => {
    it('should return true when the msw global is unset', () => {
      expect(isMswEnabled({})).toBe(true);
    });

    it('should return true when the msw global is mocked', () => {
      expect(isMswEnabled({msw: 'mocked'})).toBe(true);
    });

    it('should return false when the msw global is live', () => {
      expect(isMswEnabled({msw: 'live'})).toBe(false);
    });
  });

  describe('#createMswToggleLoader', () => {
    let channel: ReturnType<typeof createFakeChannel>;
    let baseLoader: Mock<(context: MswToggleContext & {msw?: unknown}) => Promise<object>>;
    let loader: (context: MswToggleContext) => Promise<unknown>;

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
      const context = buildContext('story-a');

      await loader(context);

      expect(baseLoader).toHaveBeenCalledWith(context);
    });

    it('should pass the story handlers to the base loader when the msw global is mocked', async () => {
      const context = buildContext('story-a', 'mocked');

      await loader(context);

      expect(baseLoader).toHaveBeenCalledWith(context);
    });

    describe('when the msw global is live', () => {
      it('should pass no handlers to the base loader', async () => {
        await loader(buildContext('story-a', 'live'));

        expect(baseLoader.mock.calls[0][0].parameters).toEqual({
          msw: undefined,
          layout: 'fullscreen',
        });
      });

      it('should not change the story parameters', async () => {
        const context = buildContext('story-a', 'live');

        await loader(context);

        expect(context.parameters).toEqual({msw: {handlers}, layout: 'fullscreen'});
      });

      it('should expose the worker the base loader set on the story context', async () => {
        const context: MswToggleContext & {msw?: unknown} = buildContext('story-a', 'live');

        await loader(context);

        expect(context.msw).toBe('worker');
      });
    });

    it('should not remount on the first render of a story', async () => {
      await loader(buildContext('story-a', 'live'));
      channel.dispatch(STORY_FINISHED, {storyId: 'story-a'});

      expect(channel.on).not.toHaveBeenCalled();
      expect(channel.emit).not.toHaveBeenCalled();
    });

    it('should not remount when the mode of the story stays the same', async () => {
      await loader(buildContext('story-a', 'mocked'));
      await loader(buildContext('story-a', 'mocked'));
      channel.dispatch(STORY_FINISHED, {storyId: 'story-a'});

      expect(channel.emit).not.toHaveBeenCalled();
    });

    it('should not remount when another story renders in another mode', async () => {
      await loader(buildContext('story-a', 'mocked'));
      await loader(buildContext('story-b', 'live'));
      channel.dispatch(STORY_FINISHED, {storyId: 'story-b'});

      expect(channel.emit).not.toHaveBeenCalled();
    });

    describe('when the mode of the current story changes', () => {
      beforeEach(async () => {
        await loader(buildContext('story-a', 'mocked'));
        await loader(buildContext('story-a', 'live'));
      });

      it('should not remount before the story render finishes', () => {
        expect(channel.emit).not.toHaveBeenCalled();
      });

      it('should remount the story once its render finishes', () => {
        channel.dispatch(STORY_FINISHED, {storyId: 'story-a'});

        expect(channel.emit).toHaveBeenCalledExactlyOnceWith(FORCE_REMOUNT, {
          storyId: 'story-a',
        });
      });

      it('should ignore another story finishing', () => {
        channel.dispatch(STORY_FINISHED, {storyId: 'story-b'});

        expect(channel.emit).not.toHaveBeenCalled();
      });

      it('should stop listening once it remounts', () => {
        channel.dispatch(STORY_FINISHED, {storyId: 'story-a'});
        channel.dispatch(STORY_FINISHED, {storyId: 'story-a'});

        expect(channel.listenerCount(STORY_FINISHED)).toBe(0);
        expect(channel.emit).toHaveBeenCalledOnce();
      });

      it('should not remount again when the remounted story renders', async () => {
        channel.dispatch(STORY_FINISHED, {storyId: 'story-a'});
        await loader(buildContext('story-a', 'live'));
        channel.dispatch(STORY_FINISHED, {storyId: 'story-a'});

        expect(channel.emit).toHaveBeenCalledOnce();
      });

      it('should keep a single pending remount when the mode changes again first', async () => {
        await loader(buildContext('story-a', 'mocked'));
        channel.dispatch(STORY_FINISHED, {storyId: 'story-a'});

        expect(channel.listenerCount(STORY_FINISHED)).toBe(0);
        expect(channel.emit).toHaveBeenCalledOnce();
      });

      it('should cancel the pending remount when another story renders first', async () => {
        await loader(buildContext('story-b', 'live'));
        channel.dispatch(STORY_FINISHED, {storyId: 'story-a'});

        expect(channel.listenerCount(STORY_FINISHED)).toBe(0);
        expect(channel.emit).not.toHaveBeenCalled();
      });
    });
  });
});
