export interface MswToggleContext {
  id: string;
  globals: Record<string, unknown>;
  parameters: Record<string, unknown>;
}

interface MswToggleChannel {
  on(eventName: string, listener: (event: {storyId?: string}) => void): void;
  off(eventName: string, listener: (event: {storyId?: string}) => void): void;
  emit(eventName: string, ...args: unknown[]): void;
}

interface MswToggleLoaderOptions<Context extends MswToggleContext> {
  baseLoader: (context: Context) => unknown;
  channel: MswToggleChannel;
  events: {forceRemount: string; storyFinished: string};
}

/**
 * Whether the story's requests go to MSW. The `msw` global is unset in tests, Chromatic and any
 * URL that doesn't name it, so mocking stays on unless someone explicitly asks for `live`.
 */
export function isMswEnabled(globals: Record<string, unknown>) {
  return globals.msw !== 'live';
}

/**
 * Wraps the MSW loader so the `msw` toolbar global can send a story's requests to the live APIs.
 *
 * Changing a global only re-renders the story, which runs the loaders but not the play function
 * the Example Pages use to initialize their interface. So when the mode of the current story
 * changes, the story is remounted once its re-render finishes. Remounting earlier, while the
 * render is pending, makes Storybook reload the whole page.
 */
export function createMswToggleLoader<Context extends MswToggleContext>({
  baseLoader,
  channel,
  events,
}: MswToggleLoaderOptions<Context>) {
  let lastApplied: {storyId: string; enabled: boolean} | undefined;
  let pendingRemount: {storyId: string; listener: (event: {storyId?: string}) => void} | undefined;

  const cancelPendingRemount = () => {
    if (pendingRemount) {
      channel.off(events.storyFinished, pendingRemount.listener);
      pendingRemount = undefined;
    }
  };

  const remountWhenFinished = (storyId: string) => {
    cancelPendingRemount();
    const listener = (event: {storyId?: string}) => {
      if (event.storyId !== storyId) {
        return;
      }
      cancelPendingRemount();
      channel.emit(events.forceRemount, {storyId});
    };
    pendingRemount = {storyId, listener};
    channel.on(events.storyFinished, listener);
  };

  return async (context: Context) => {
    const enabled = isMswEnabled(context.globals);

    if (enabled) {
      await baseLoader(context);
    } else {
      const liveContext = {...context, parameters: {...context.parameters, msw: undefined}};
      await baseLoader(liveContext);
      if ('msw' in liveContext) {
        Object.assign(context, {msw: liveContext.msw});
      }
    }

    const modeChanged = lastApplied?.storyId === context.id && lastApplied.enabled !== enabled;
    lastApplied = {storyId: context.id, enabled};

    if (modeChanged) {
      remountWhenFinished(context.id);
    } else if (pendingRemount && pendingRemount.storyId !== context.id) {
      cancelPendingRemount();
    }

    return {};
  };
}
