import {createContext} from 'react';
import type {RestoreStatePayload} from '@coveo/thermidor-schema';

const HISTORY_KEY = 'thermidorSearch';

/** How long a step back through the run waits for the browser's `popstate` before moving on. */
const TRAVERSAL_TIMEOUT_MS = 1000;

/** The search a browser history entry of the run holds. */
export interface SearchHistoryEntry {
  /** The search surface that recorded the entry; `null` on a first entry no search owns. */
  surfaceId: string | null;
  snapshot?: RestoreStatePayload;
  /** The entry's place in the run, from 0 on its first entry. */
  index: number;
}

export function entryOf(state: unknown): SearchHistoryEntry | undefined {
  const entry = (state as Record<string, Partial<SearchHistoryEntry>> | null)?.[HISTORY_KEY];
  return entry
    ? {surfaceId: entry.surfaceId ?? null, ...entry, index: entry.index ?? 0}
    : undefined;
}

/**
 * The page's run of browser history entries: the entries of the one search the shopper can move
 * through with Back and Forward, the latest turn's. A page cannot remove history entries, so the
 * run starts on the entry the page was on, and a search that takes the run over steps back to that
 * first entry and replaces it, instead of piling its entries on those of the searches before it.
 */
export interface SearchHistoryRun {
  /**
   * Makes `surfaceId` the search the run belongs to, with its first search on the run's first
   * entry. Entries the surface already holds, as after a reload, are kept.
   */
  claim(surfaceId: string, snapshot: RestoreStatePayload): void;
  /** Adds an entry for a search the run's surface settled on. */
  record(surfaceId: string, snapshot: RestoreStatePayload): void;
  /** Updates the current entry of the run's surface, such as with the answer of a restore. */
  replace(surfaceId: string, snapshot: RestoreStatePayload): void;
  /**
   * Gives the run up: its first entry then holds no search, so Back leaves the page. Deferred by
   * a task, so a surface that mounts again claims the run back without a step through the history.
   */
  release(surfaceId: string): void;
  /** Calls `listener` with the entry each Back or Forward of the shopper lands on. */
  subscribe(listener: (entry: SearchHistoryEntry | undefined) => void): () => void;
  /** Stops following the browser history. */
  dispose(): void;
}

export function createSearchHistoryRun(win: Window = window): SearchHistoryRun {
  const {history} = win;
  const listeners = new Set<(entry: SearchHistoryEntry | undefined) => void>();
  let owner: string | undefined;
  let lastIndex = entryOf(history.state)?.index ?? 0;
  let queue = Promise.resolve();
  let endTraversal: (() => void) | undefined;
  let pendingRelease: {surfaceId: string; timer: ReturnType<typeof setTimeout>} | undefined;
  let disposed = false;

  const enqueue = (operation: () => void | Promise<void>) => {
    queue = queue
      .then(() => (disposed ? undefined : operation()))
      .catch((error) => console.error('Could not update the search history', error));
  };

  const write = (entry: SearchHistoryEntry, mode: 'push' | 'replace') => {
    const state = {[HISTORY_KEY]: entry};
    if (mode === 'push') {
      history.pushState(state, '');
    } else {
      history.replaceState(state, '');
    }
    lastIndex = entry.index;
  };

  const traverse = (delta: number) =>
    new Promise<void>((resolve) => {
      const end = () => {
        clearTimeout(timer);
        endTraversal = undefined;
        resolve();
      };
      const timer = setTimeout(end, TRAVERSAL_TIMEOUT_MS);
      endTraversal = end;
      history.go(delta);
    });

  const rewind = async () => {
    const index = entryOf(history.state)?.index ?? 0;
    if (index > 0) {
      await traverse(-index);
    }
  };

  const onPopState = (event: PopStateEvent) => {
    const entry = entryOf(event.state);
    const movedBack = entry !== undefined && entry.index < lastIndex;
    lastIndex = entry?.index ?? 0;
    if (endTraversal) {
      endTraversal();
      return;
    }
    // An entry left by a search the run no longer belongs to, ahead of its entries: Back goes on
    // to the run's own entries instead of stopping on one that would leave the page as it is.
    if (entry && entry.surfaceId !== owner && movedBack) {
      history.back();
      return;
    }
    for (const listener of [...listeners]) {
      listener(entry);
    }
  };
  win.addEventListener('popstate', onPopState);

  const cancelRelease = (surfaceId: string) => {
    if (pendingRelease?.surfaceId === surfaceId) {
      clearTimeout(pendingRelease.timer);
      pendingRelease = undefined;
    }
  };

  return {
    claim(surfaceId, snapshot) {
      cancelRelease(surfaceId);
      if (owner === surfaceId) {
        return;
      }
      owner = surfaceId;
      enqueue(async () => {
        const current = entryOf(history.state);
        if (current?.surfaceId !== surfaceId) {
          await rewind();
        }
        if (owner === surfaceId) {
          write({surfaceId, snapshot, index: entryOf(history.state)?.index ?? 0}, 'replace');
        }
      });
    },
    record(surfaceId, snapshot) {
      enqueue(() => {
        const current = entryOf(history.state);
        if (owner !== surfaceId || !current) {
          return;
        }
        if (current.surfaceId !== surfaceId) {
          // Forward led to an entry an earlier search left: the search takes its place.
          write({surfaceId, snapshot, index: current.index}, 'replace');
        } else if (JSON.stringify(current.snapshot) !== JSON.stringify(snapshot)) {
          write({surfaceId, snapshot, index: current.index + 1}, 'push');
        }
      });
    },
    replace(surfaceId, snapshot) {
      enqueue(() => {
        const current = entryOf(history.state);
        if (owner === surfaceId && current?.surfaceId === surfaceId) {
          write({...current, snapshot}, 'replace');
        }
      });
    },
    release(surfaceId) {
      if (owner !== surfaceId) {
        return;
      }
      cancelRelease(surfaceId);
      const timer = setTimeout(() => {
        pendingRelease = undefined;
        if (owner !== surfaceId) {
          return;
        }
        owner = undefined;
        enqueue(async () => {
          await rewind();
          if (owner === undefined) {
            write({surfaceId: null, index: 0}, 'replace');
          }
        });
      });
      pendingRelease = {surfaceId, timer};
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    dispose() {
      disposed = true;
      if (pendingRelease) {
        clearTimeout(pendingRelease.timer);
      }
      endTraversal?.();
      win.removeEventListener('popstate', onPopState);
      listeners.clear();
    },
  };
}

let pageRun: SearchHistoryRun | undefined;

/** The run of the page's browser history, shared by every search the page draws. */
export function pageSearchHistoryRun(): SearchHistoryRun {
  pageRun ??= createSearchHistoryRun();
  return pageRun;
}

/** The run the searches below record their history in; the page's by default. */
export const SearchHistoryRunContext = createContext<SearchHistoryRun | undefined>(undefined);
