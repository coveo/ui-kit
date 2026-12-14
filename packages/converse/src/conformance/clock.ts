import {vi} from 'vitest';

/** The logical clock's start, 2026-01-01T00:00:00.000Z (README, "Time"). */
const EPOCH_MS = Date.UTC(2026, 0, 1);

/** Rounds of macrotask turns that let every promise chain ready at the current time run. */
const SETTLE_ROUNDS = 25;

/**
 * The scenario's logical clock, on Vitest's fake timers. It records when each pending timer is due,
 * so it can move from one due time to the next and let everything a timer starts finish before the
 * clock moves on, as the README's "Time" section requires.
 */
export interface LogicalClock {
  /** Lets everything ready at the current time happen. */
  settle(): Promise<void>;
  /** Moves the clock forward by `ms`, firing every timer due on the way at its due time. */
  advance(ms: number): Promise<void>;
  /** Fires pending timers in due order until none is left; `false` when they keep coming. */
  runPending(maxTimers?: number): Promise<boolean>;
  uninstall(): void;
}

export function installLogicalClock(): LogicalClock {
  vi.useFakeTimers({
    toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date'],
    now: EPOCH_MS,
  });
  const fakeSetTimeout = globalThis.setTimeout;
  const fakeClearTimeout = globalThis.clearTimeout;
  const due = new Map<ReturnType<typeof setTimeout>, number>();

  const trackedSetTimeout = ((
    handler: (...args: unknown[]) => void,
    ms?: number,
    ...args: unknown[]
  ) => {
    const id = fakeSetTimeout(() => {
      due.delete(id);
      handler(...args);
    }, ms);
    due.set(id, Date.now() + Math.max(0, ms ?? 0));
    return id;
  }) as typeof setTimeout;
  const trackedClearTimeout = ((id: ReturnType<typeof setTimeout> | undefined) => {
    if (id !== undefined) {
      due.delete(id);
    }
    fakeClearTimeout(id);
  }) as typeof clearTimeout;
  vi.stubGlobal('setTimeout', trackedSetTimeout);
  vi.stubGlobal('clearTimeout', trackedClearTimeout);

  const nextDue = () => (due.size === 0 ? undefined : Math.min(...due.values()));

  const settle = async () => {
    for (let round = 0; round < SETTLE_ROUNDS; round++) {
      await vi.advanceTimersByTimeAsync(0);
      await new Promise<void>((resolve) => setImmediate(resolve));
    }
  };

  return {
    settle,
    async advance(ms) {
      const target = Date.now() + ms;
      await settle();
      for (let next = nextDue(); next !== undefined && next <= target; next = nextDue()) {
        await vi.advanceTimersByTimeAsync(Math.max(0, next - Date.now()));
        await settle();
      }
      await vi.advanceTimersByTimeAsync(Math.max(0, target - Date.now()));
      await settle();
    },
    async runPending(maxTimers = 1000) {
      await settle();
      for (let fired = 0, next = nextDue(); next !== undefined; next = nextDue(), fired++) {
        if (fired >= maxTimers) {
          return false;
        }
        await vi.advanceTimersByTimeAsync(Math.max(0, next - Date.now()));
        await settle();
      }
      return true;
    },
    uninstall() {
      vi.useRealTimers();
    },
  };
}
