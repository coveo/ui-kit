import {describe, it, expect, afterEach, beforeEach, vi} from 'vitest';
import {act, cleanup, waitFor} from '@testing-library/react';
import {mountSurface} from '../mount-surface.harness.js';
import {EarlierTurnContext, RestoredSurfacesContext} from '../surface-controls.js';
import {
  createSearchHistoryRun,
  SearchHistoryRunContext,
  type SearchHistoryRun,
} from './search-history-run.js';

const SURFACE_ID = 'test-surface';

function paginationState(page: number) {
  return {path: '/state/pagination', value: {page, pageSize: 12, totalEntries: 43, totalPages: 4}};
}

let run: SearchHistoryRun;

function mountSearch(
  dispatchGate?: () => Promise<void>,
  {restored = false, earlier = false}: {restored?: boolean; earlier?: boolean} = {}
) {
  return mountSurface({
    dispatchGate,
    wrapper: ({children}) => (
      <SearchHistoryRunContext.Provider value={run}>
        <EarlierTurnContext.Provider value={earlier}>
          <RestoredSurfacesContext.Provider value={restored}>
            {children}
          </RestoredSurfacesContext.Provider>
        </EarlierTurnContext.Provider>
      </SearchHistoryRunContext.Provider>
    ),
    component: {component: 'CommerceSearch', mainChild: 'pagination'},
    children: [
      {
        id: 'pagination',
        component: 'Pagination',
        page: {path: '/state/pagination/page'},
        pageSize: {path: '/state/pagination/pageSize'},
        totalEntries: {path: '/state/pagination/totalEntries'},
        totalPages: {path: '/state/pagination/totalPages'},
      },
    ],
    dataModel: [paginationState(0)],
  });
}

function popTo(state: unknown) {
  act(() => {
    window.history.replaceState(state, '');
    window.dispatchEvent(new PopStateEvent('popstate', {state}));
  });
}

describe('useSearchHistory', () => {
  beforeEach(() => {
    // A new entry drops the entries an earlier test left ahead of it.
    window.history.pushState(null, '');
    run = createSearchHistoryRun();
  });

  afterEach(() => {
    cleanup();
    run.dispose();
    vi.restoreAllMocks();
  });

  it('puts its first search on the current entry, and adds one for each search after', async () => {
    const pushState = vi.spyOn(window.history, 'pushState');
    const {pushDataModel} = mountSearch();

    await waitFor(() =>
      expect(window.history.state).toEqual({
        thermidorSearch: {
          surfaceId: SURFACE_ID,
          snapshot: {query: '', page: 0, pageSize: 12},
          index: 0,
        },
      })
    );
    expect(pushState).not.toHaveBeenCalled();
    pushDataModel([paginationState(1)]);

    await waitFor(() =>
      expect(window.history.state).toEqual({
        thermidorSearch: {
          surfaceId: SURFACE_ID,
          snapshot: {query: '', page: 1, pageSize: 12},
          index: 1,
        },
      })
    );
    expect(pushState).toHaveBeenCalledTimes(1);
  });

  it('restores its previous search when the shopper goes back', async () => {
    const {lastAction, pushDataModel} = mountSearch();
    await waitFor(() => expect(window.history.state).not.toBeNull());
    pushDataModel([paginationState(1)]);
    await waitFor(() => expect(window.history.state.thermidorSearch.index).toBe(1));

    act(() => window.history.back());

    await waitFor(() => expect(lastAction()?.name).toBe('restoreState'));
    expect(lastAction()?.context).toEqual({query: '', page: 0, pageSize: 12});
  });

  it('leaves no search on the first entry once the surface goes away', async () => {
    const {pushDataModel, unmount} = mountSearch();
    await waitFor(() => expect(window.history.state).not.toBeNull());
    pushDataModel([paginationState(1)]);
    await waitFor(() => expect(window.history.state.thermidorSearch.index).toBe(1));

    unmount();

    await waitFor(() =>
      expect(window.history.state).toEqual({thermidorSearch: {surfaceId: null, index: 0}})
    );
  });

  it('restores the search of an entry the browser goes back to', async () => {
    const {lastAction} = mountSearch();
    await waitFor(() => expect(window.history.state).not.toBeNull());

    const snapshot = {query: 'surf', page: 2, pageSize: 12};
    popTo({thermidorSearch: {surfaceId: SURFACE_ID, snapshot}});

    await waitFor(() => expect(lastAction()?.name).toBe('restoreState'));
    expect(lastAction()?.context).toEqual(snapshot);
  });

  it('ignores the entries of another surface, such as an earlier search', async () => {
    const {actions} = mountSearch();
    await waitFor(() => expect(window.history.state).not.toBeNull());

    popTo({
      thermidorSearch: {surfaceId: 'other-surface', snapshot: {query: '', page: 0, pageSize: 12}},
    });

    expect(actions).toEqual([]);
  });

  it.each([
    ['a restored surface, whose actions the session refuses', {restored: true}],
    ['a surface of an earlier turn, which the session no longer answers', {earlier: true}],
  ])('keeps no history for %s', async (_, flags) => {
    const pushState = vi.spyOn(window.history, 'pushState');
    const replaceState = vi.spyOn(window.history, 'replaceState');
    const {actions} = mountSearch(undefined, flags);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(replaceState).not.toHaveBeenCalled();

    popTo({
      thermidorSearch: {surfaceId: SURFACE_ID, snapshot: {query: 'surf', page: 2, pageSize: 12}},
    });

    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(pushState).not.toHaveBeenCalled();
    expect(actions).toEqual([]);
  });

  it('updates the restored entry with its answer instead of adding one', async () => {
    const pushState = vi.spyOn(window.history, 'pushState');
    const {pushDataModel, lastAction} = mountSearch();
    await waitFor(() => expect(window.history.state).not.toBeNull());

    popTo({thermidorSearch: {surfaceId: SURFACE_ID, snapshot: {query: '', page: 3, pageSize: 12}}});
    await waitFor(() => expect(lastAction()?.name).toBe('restoreState'));
    pushDataModel([paginationState(2)]);

    await waitFor(() =>
      expect(window.history.state).toEqual({
        thermidorSearch: {
          surfaceId: SURFACE_ID,
          snapshot: {query: '', page: 2, pageSize: 12},
          index: 0,
        },
      })
    );
    expect(pushState).not.toHaveBeenCalled();
  });

  it('drops a queued restore when the browser moves on to another entry', async () => {
    let release = () => {};
    const gate = () =>
      new Promise<void>((resolve) => {
        release = resolve;
      });
    const pushState = vi.spyOn(window.history, 'pushState');
    const {actions, pushDataModel} = mountSearch(gate);
    await waitFor(() => expect(window.history.state).not.toBeNull());

    popTo({thermidorSearch: {surfaceId: SURFACE_ID, snapshot: {query: '', page: 1, pageSize: 12}}});
    await waitFor(() => expect(actions).toHaveLength(1));
    popTo({thermidorSearch: {surfaceId: SURFACE_ID, snapshot: {query: '', page: 2, pageSize: 12}}});
    const other = {
      thermidorSearch: {surfaceId: 'other-surface', snapshot: {query: '', page: 0, pageSize: 12}},
    };
    popTo(other);
    await act(async () => release());
    pushDataModel([paginationState(1)]);

    await waitFor(() => expect(window.history.state).toEqual(other));
    expect(actions.map((action) => action.context)).toEqual([{query: '', page: 1, pageSize: 12}]);
    expect(pushState).not.toHaveBeenCalled();
  });

  it('leaves the history alone when a search answers after the browser moved away', async () => {
    let release = () => {};
    const gate = () =>
      new Promise<void>((resolve) => {
        release = resolve;
      });
    const pushState = vi.spyOn(window.history, 'pushState');
    const {actions, findByRole, pushDataModel} = mountSearch(gate);
    await waitFor(() => expect(window.history.state).not.toBeNull());

    const page2 = await findByRole('button', {name: 'Page 2'});
    act(() => page2.click());
    await waitFor(() => expect(actions).toHaveLength(1));
    popTo(null);
    await act(async () => release());
    pushDataModel([paginationState(1)]);

    await waitFor(() => expect(actions.map((action) => action.name)).toEqual(['selectPage']));
    expect(window.history.state).toBeNull();
    expect(pushState).not.toHaveBeenCalled();
  });

  it('adds an entry for the next search after a restore fails', async () => {
    const pushState = vi.spyOn(window.history, 'pushState');
    const {lastAction, pushDataModel} = mountSearch(() => Promise.reject(new Error('429')));
    await waitFor(() => expect(window.history.state).not.toBeNull());

    popTo({thermidorSearch: {surfaceId: SURFACE_ID, snapshot: {query: '', page: 3, pageSize: 12}}});
    await waitFor(() => expect(lastAction()?.name).toBe('restoreState'));
    pushDataModel([paginationState(2)]);

    await waitFor(() => expect(pushState).toHaveBeenCalledTimes(1));
  });
});
