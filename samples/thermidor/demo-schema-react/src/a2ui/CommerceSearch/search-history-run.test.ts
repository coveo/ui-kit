import {describe, it, expect, afterEach, beforeEach, vi} from 'vitest';
import {
  createSearchHistoryRun,
  entryOf,
  type SearchHistoryEntry,
  type SearchHistoryRun,
} from './search-history-run.js';

function search(query: string, page = 0) {
  return {query, page, pageSize: 12};
}

function current() {
  return entryOf(window.history.state);
}

async function settle(expected: Partial<SearchHistoryEntry>) {
  await vi.waitFor(() => expect(current()).toMatchObject(expected));
}

/** Moves through the history as the shopper does, and waits for the run to answer. */
async function go(delta: number, expected: Partial<SearchHistoryEntry>) {
  window.history.go(delta);
  await settle(expected);
}

describe('createSearchHistoryRun', () => {
  let run: SearchHistoryRun;
  let base: number;

  beforeEach(() => {
    // A new entry drops the entries an earlier test left ahead of it.
    window.history.pushState(null, '');
    base = window.history.length;
    run = createSearchHistoryRun();
  });

  afterEach(() => {
    run.dispose();
  });

  it('puts the first search on the entry the page is on', async () => {
    run.claim('a', search('wetsuits'));

    await settle({surfaceId: 'a', snapshot: search('wetsuits'), index: 0});
    expect(window.history.length).toBe(base);
  });

  it('adds an entry for each other search, and none for the same one', async () => {
    run.claim('a', search('wetsuits'));
    run.record('a', search('wetsuits'));
    run.record('a', search('wetsuits', 1));

    await settle({surfaceId: 'a', snapshot: search('wetsuits', 1), index: 1});
    expect(window.history.length).toBe(base + 1);
  });

  it('tells its listeners which entry Back lands on', async () => {
    const listener = vi.fn();
    run.subscribe(listener);
    run.claim('a', search('wetsuits'));
    run.record('a', search('wetsuits', 1));
    await settle({index: 1});

    await go(-1, {index: 0});

    await vi.waitFor(() =>
      expect(listener).toHaveBeenCalledWith({
        surfaceId: 'a',
        snapshot: search('wetsuits'),
        index: 0,
      })
    );
  });

  it('gives the first entry to a search that takes the run over', async () => {
    run.claim('a', search('wetsuits'));
    run.record('a', search('wetsuits', 1));
    run.record('a', search('wetsuits', 2));
    await settle({index: 2});

    run.claim('b', search('kayaks'));
    await settle({surfaceId: 'b', snapshot: search('kayaks'), index: 0});
    run.record('b', search('kayaks', 1));

    await settle({surfaceId: 'b', index: 1});
    expect(window.history.length).toBe(base + 1);
  });

  it('goes on past the entries of an earlier search when going back', async () => {
    const listener = vi.fn();
    run.subscribe(listener);
    run.claim('a', search('wetsuits'));
    run.record('a', search('wetsuits', 1));
    run.record('a', search('wetsuits', 2));
    await settle({index: 2});
    run.claim('b', search('kayaks'));
    await settle({surfaceId: 'b', index: 0});

    await go(2, {surfaceId: 'a', index: 2});
    await go(-1, {surfaceId: 'b', index: 0});

    expect(listener).toHaveBeenLastCalledWith({
      surfaceId: 'b',
      snapshot: search('kayaks'),
      index: 0,
    });
  });

  it('puts a search on an entry of an earlier search that Forward led to', async () => {
    run.claim('a', search('wetsuits'));
    run.record('a', search('wetsuits', 1));
    await settle({index: 1});
    run.claim('b', search('kayaks'));
    await settle({surfaceId: 'b', index: 0});
    await go(1, {surfaceId: 'a', index: 1});

    run.record('b', search('kayaks', 1));

    await settle({surfaceId: 'b', snapshot: search('kayaks', 1), index: 1});
    expect(window.history.length).toBe(base + 1);
    await go(-1, {surfaceId: 'b', snapshot: search('kayaks'), index: 0});
  });

  it('leaves no search on the first entry once the run is given up', async () => {
    run.claim('a', search('wetsuits'));
    run.record('a', search('wetsuits', 1));
    await settle({index: 1});

    run.release('a');

    await settle({surfaceId: null, index: 0});
    expect(current()?.snapshot).toBeUndefined();
  });

  it('keeps the entries of a surface that mounts again', async () => {
    run.claim('a', search('wetsuits'));
    run.record('a', search('wetsuits', 1));
    await settle({index: 1});

    run.release('a');
    run.claim('a', search('wetsuits', 1));
    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(current()).toEqual({surfaceId: 'a', snapshot: search('wetsuits', 1), index: 1});
  });

  it('keeps the entries a surface already holds, as after a reload', async () => {
    run.claim('a', search('wetsuits'));
    run.record('a', search('wetsuits', 1));
    await settle({index: 1});
    run.dispose();

    run = createSearchHistoryRun();
    run.claim('a', search('wetsuits', 1));
    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(current()).toEqual({surfaceId: 'a', snapshot: search('wetsuits', 1), index: 1});
    expect(window.history.length).toBe(base + 1);
  });

  it('updates the current entry in place', async () => {
    run.claim('a', search('wetsuits'));
    run.record('a', search('wetsuits', 1));
    await settle({index: 1});

    run.replace('a', search('wetsuits', 2));

    await settle({snapshot: search('wetsuits', 2), index: 1});
    expect(window.history.length).toBe(base + 1);
  });

  it('ignores a surface the run does not belong to', async () => {
    run.claim('a', search('wetsuits'));
    await settle({surfaceId: 'a'});

    run.record('b', search('kayaks'));
    run.replace('b', search('kayaks'));
    run.release('b');
    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(current()).toEqual({surfaceId: 'a', snapshot: search('wetsuits'), index: 0});
  });
});
