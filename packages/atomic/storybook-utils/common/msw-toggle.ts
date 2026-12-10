import type {GlobalTypes, Globals} from 'storybook/internal/types';

/**
 * The tag of the stories that can use the live APIs: the Example Pages, whose sample
 * configurations point to a public org where their fields exist.
 */
export const MSW_LIVE_TAG = 'live-api';

export interface MswToggleContext {
  id: string;
  tags?: string[];
  globals: Record<string, unknown>;
  parameters: Record<string, unknown>;
  viewMode?: string;
  abortSignal?: AbortSignal;
}

type StoryFinishedListener = (event: {storyId?: string}) => void;

interface MswToggleChannel {
  on(eventName: string, listener: StoryFinishedListener): void;
  off(eventName: string, listener: StoryFinishedListener): void;
  emit(eventName: string, ...args: unknown[]): void;
}

interface MswToggleLoaderOptions<Context extends MswToggleContext> {
  baseLoader: (context: Context) => unknown;
  channel: MswToggleChannel;
  events: {forceRemount: string; storyFinished: string};
}

/**
 * The toolbar switch for the `msw` global, or nothing when the switch isn't available. Storybook
 * drops URL globals it doesn't declare, so without the switch `globals=msw:live` does nothing.
 */
export function mswToggleGlobals(available: boolean): {
  globalTypes?: GlobalTypes;
  initialGlobals?: Globals;
} {
  if (!available) {
    return {};
  }
  return {
    globalTypes: {
      msw: {
        description: 'API mocking (MSW)',
        toolbar: {
          icon: 'lightning',
          dynamicTitle: true,
          items: [
            {value: 'mocked', title: 'Mocked APIs'},
            {value: 'live', title: 'Live APIs (Example Pages)'},
          ],
        },
      },
    },
    initialGlobals: {msw: 'mocked'},
  };
}

/**
 * Whether the story's requests go to MSW. Only stories tagged `live-api` can use the live APIs,
 * and only when the `msw` global is `live`. The global is unset in tests, Chromatic, builds
 * without the switch and any URL that doesn't name it, so mocking stays on unless someone
 * explicitly asks for `live`.
 */
export function isMswEnabled(context: Pick<MswToggleContext, 'globals' | 'tags'>) {
  return context.globals.msw !== 'live' || !context.tags?.includes(MSW_LIVE_TAG);
}

/**
 * Wraps the MSW loader so the `msw` toolbar global can send the requests of a story tagged
 * `live-api` to the live APIs. Other stories always stay mocked, so they never remount either.
 *
 * Changing a global only re-renders the story, which runs the loaders but not the play function
 * the Example Pages use to initialize their interface. So when the mode changes during a
 * re-render of a story on its canvas, the story is remounted once that re-render finishes.
 * Remounting earlier, while a render is pending, makes Storybook reload the whole page.
 *
 * The mode is remembered per render, keyed by its abort signal: Storybook keeps one signal across
 * the re-renders of a story and replaces it when the story is remounted or rendered anew. So a
 * fresh render never remounts, and a remount scheduled by a render that was aborted since is
 * dropped. Docs pages are never remounted, because one remount reaches every copy of a story on
 * the page, including copies that are still playing.
 */
export function createMswToggleLoader<Context extends MswToggleContext>({
  baseLoader,
  channel,
  events,
}: MswToggleLoaderOptions<Context>) {
  const modeBySignal = new WeakMap<AbortSignal, boolean>();
  let pendingListener: StoryFinishedListener | undefined;

  const cancelPendingRemount = () => {
    if (pendingListener) {
      channel.off(events.storyFinished, pendingListener);
      pendingListener = undefined;
    }
  };

  const remountWhenFinished = (storyId: string, signal: AbortSignal) => {
    cancelPendingRemount();
    const listener: StoryFinishedListener = (event) => {
      if (event.storyId !== storyId) {
        return;
      }
      cancelPendingRemount();
      if (!signal.aborted) {
        channel.emit(events.forceRemount, {storyId});
      }
    };
    pendingListener = listener;
    channel.on(events.storyFinished, listener);
  };

  return async (context: Context) => {
    const enabled = isMswEnabled(context);

    if (enabled) {
      await baseLoader(context);
    } else {
      const liveContext = {...context, parameters: {...context.parameters, msw: undefined}};
      await baseLoader(liveContext);
      if ('msw' in liveContext) {
        Object.assign(context, {msw: liveContext.msw});
      }
    }

    const signal = context.abortSignal;
    if (!signal || context.viewMode !== 'story') {
      return {};
    }

    const previousMode = modeBySignal.get(signal);
    modeBySignal.set(signal, enabled);
    if (previousMode !== undefined && previousMode !== enabled) {
      remountWhenFinished(context.id, signal);
    }

    return {};
  };
}
