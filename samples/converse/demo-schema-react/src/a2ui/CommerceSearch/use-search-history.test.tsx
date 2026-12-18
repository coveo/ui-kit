import {describe, it, expect, afterEach, beforeEach, vi} from 'vitest';
import {act, cleanup, waitFor} from '@testing-library/react';
import {useSyncExternalStore} from 'react';
import {mountSurface} from '../mount-surface.harness.js';
import {
  CoveredSurfacesContext,
  CoveringAddressContext,
  EarlierTurnContext,
  RestoredSurfacesContext,
} from '../surface-controls.js';

const SURFACE_ID = 'test-surface';

function paginationState(page: number) {
  return {path: '/state/pagination', value: {page, pageSize: 12, totalEntries: 43, totalPages: 4}};
}

/**
 * Whether a page of the app, such as a product's page, covers the surface, and whether the address
 * shows one, as a test sets them.
 */
function createCover() {
  let covered = false;
  let address = false;
  const listeners = new Set<() => void>();
  return {
    set(value: boolean) {
      act(() => {
        covered = value;
        listeners.forEach((listener) => listener());
      });
    },
    setAddress(value: boolean) {
      address = value;
    },
    coversAddress: () => address,
    use() {
      return useSyncExternalStore(
        (listener) => {
          listeners.add(listener);
          return () => listeners.delete(listener);
        },
        () => covered
      );
    },
  };
}

function mountSearch(
  dispatchGate?: () => Promise<void>,
  {
    restored = false,
    earlier = false,
    cover = createCover(),
  }: {restored?: boolean; earlier?: boolean; cover?: ReturnType<typeof createCover>} = {}
) {
  return mountSurface({
    dispatchGate,
    wrapper: ({children}) => (
      <EarlierTurnContext.Provider value={earlier}>
        <RestoredSurfacesContext.Provider value={restored}>
          <CoveredSurfacesContext.Provider value={cover.use()}>
            <CoveringAddressContext.Provider value={cover.coversAddress}>
              {children}
            </CoveringAddressContext.Provider>
          </CoveredSurfacesContext.Provider>
        </RestoredSurfacesContext.Provider>
      </EarlierTurnContext.Provider>
    ),
    component: {component: 'CommerceSearch', mainChild: 'pagination'},
    children: [
      {
        id: 'pagination',
        component: 'Pagination',
        page: {'@path': '/state/pagination/page'},
        pageSize: {'@path': '/state/pagination/pageSize'},
        totalEntries: {'@path': '/state/pagination/totalEntries'},
        totalPages: {'@path': '/state/pagination/totalPages'},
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
    window.history.replaceState(null, '');
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('records each search the surface settles on as a history entry', async () => {
    const pushState = vi.spyOn(window.history, 'pushState');
    const {pushDataModel} = mountSearch();

    await waitFor(() => expect(pushState).toHaveBeenCalledTimes(1));
    pushDataModel([paginationState(1)]);

    await waitFor(() => expect(pushState).toHaveBeenCalledTimes(2));
    expect(window.history.state).toEqual({
      converseSearch: {surfaceId: SURFACE_ID, snapshot: {query: '', page: 1, pageSize: 12}},
    });
  });

  it('restores the search of an entry the browser goes back to', async () => {
    const {lastAction} = mountSearch();
    await waitFor(() => expect(window.history.state).not.toBeNull());

    const snapshot = {query: 'surf', page: 2, pageSize: 12};
    popTo({converseSearch: {surfaceId: SURFACE_ID, snapshot}});

    await waitFor(() => expect(lastAction()?.name).toBe('restoreState'));
    expect(lastAction()?.context).toEqual(snapshot);
  });

  it('ignores the entries of another surface, such as an earlier search', async () => {
    const {actions} = mountSearch();
    await waitFor(() => expect(window.history.state).not.toBeNull());

    popTo({
      converseSearch: {surfaceId: 'other-surface', snapshot: {query: '', page: 0, pageSize: 12}},
    });

    expect(actions).toEqual([]);
  });

  it.each([
    ['a restored surface, whose actions the session refuses', {restored: true}],
    ['a surface of an earlier turn, which the session no longer answers', {earlier: true}],
  ])('keeps no history for %s', async (_, flags) => {
    const pushState = vi.spyOn(window.history, 'pushState');
    const {actions} = mountSearch(undefined, flags);

    popTo({
      converseSearch: {surfaceId: SURFACE_ID, snapshot: {query: 'surf', page: 2, pageSize: 12}},
    });

    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(pushState).not.toHaveBeenCalled();
    expect(actions).toEqual([]);
  });

  it('updates the restored entry with its answer instead of adding one', async () => {
    const pushState = vi.spyOn(window.history, 'pushState');
    const {pushDataModel, lastAction} = mountSearch();
    await waitFor(() => expect(pushState).toHaveBeenCalledTimes(1));

    popTo({converseSearch: {surfaceId: SURFACE_ID, snapshot: {query: '', page: 3, pageSize: 12}}});
    await waitFor(() => expect(lastAction()?.name).toBe('restoreState'));
    pushDataModel([paginationState(2)]);

    await waitFor(() =>
      expect(window.history.state).toEqual({
        converseSearch: {surfaceId: SURFACE_ID, snapshot: {query: '', page: 2, pageSize: 12}},
      })
    );
    expect(pushState).toHaveBeenCalledTimes(1);
  });

  it('drops a queued restore when the browser moves on to another entry', async () => {
    let release = () => {};
    const gate = () =>
      new Promise<void>((resolve) => {
        release = resolve;
      });
    const pushState = vi.spyOn(window.history, 'pushState');
    const {actions, pushDataModel} = mountSearch(gate);
    await waitFor(() => expect(pushState).toHaveBeenCalledTimes(1));

    popTo({converseSearch: {surfaceId: SURFACE_ID, snapshot: {query: '', page: 1, pageSize: 12}}});
    await waitFor(() => expect(actions).toHaveLength(1));
    popTo({converseSearch: {surfaceId: SURFACE_ID, snapshot: {query: '', page: 2, pageSize: 12}}});
    const other = {
      converseSearch: {surfaceId: 'other-surface', snapshot: {query: '', page: 0, pageSize: 12}},
    };
    popTo(other);
    await act(async () => release());
    pushDataModel([paginationState(1)]);

    await waitFor(() => expect(window.history.state).toEqual(other));
    expect(actions.map((action) => action.context)).toEqual([{query: '', page: 1, pageSize: 12}]);
    expect(pushState).toHaveBeenCalledTimes(1);
  });

  it('leaves the history alone when a search answers after the browser moved away', async () => {
    let release = () => {};
    const gate = () =>
      new Promise<void>((resolve) => {
        release = resolve;
      });
    const pushState = vi.spyOn(window.history, 'pushState');
    const {actions, findByRole, pushDataModel} = mountSearch(gate);
    await waitFor(() => expect(pushState).toHaveBeenCalledTimes(1));

    const page2 = await findByRole('button', {name: 'Page 2'});
    act(() => page2.click());
    await waitFor(() => expect(actions).toHaveLength(1));
    popTo(null);
    await act(async () => release());
    pushDataModel([paginationState(1)]);

    await waitFor(() => expect(actions.map((action) => action.name)).toEqual(['selectPage']));
    expect(window.history.state).toBeNull();
    expect(pushState).toHaveBeenCalledTimes(1);
  });

  it('records nothing while a page covers the surface, and the search it settled on once it shows again', async () => {
    const cover = createCover();
    const pushState = vi.spyOn(window.history, 'pushState');
    const {pushDataModel} = mountSearch(undefined, {cover});
    await waitFor(() => expect(pushState).toHaveBeenCalledTimes(1));

    cover.set(true);
    pushDataModel([paginationState(1)]);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(pushState).toHaveBeenCalledTimes(1);

    cover.set(false);

    await waitFor(() => expect(pushState).toHaveBeenCalledTimes(2));
    expect(window.history.state).toEqual({
      converseSearch: {surfaceId: SURFACE_ID, snapshot: {query: '', page: 1, pageSize: 12}},
    });
  });

  it('restores nothing when the browser goes back from a page that covers the surface', async () => {
    const cover = createCover();
    const pushState = vi.spyOn(window.history, 'pushState');
    const {actions} = mountSearch(undefined, {cover});
    await waitFor(() => expect(pushState).toHaveBeenCalledTimes(1));
    const shown = window.history.state;

    cover.set(true);
    popTo(shown);
    cover.set(false);
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(actions).toEqual([]);
    expect(pushState).toHaveBeenCalledTimes(1);
  });

  it('records the search that answers after the browser went forward to a page that covers the surface', async () => {
    let release = () => {};
    const gate = () =>
      new Promise<void>((resolve) => {
        release = resolve;
      });
    const cover = createCover();
    const pushState = vi.spyOn(window.history, 'pushState');
    const {actions, findByRole, pushDataModel} = mountSearch(gate, {cover});
    await waitFor(() => expect(pushState).toHaveBeenCalledTimes(1));
    const conversation = window.history.state;

    const page2 = await findByRole('button', {name: 'Page 2'});
    act(() => page2.click());
    await waitFor(() => expect(actions).toHaveLength(1));
    cover.setAddress(true);
    popTo({product: 'board'});
    cover.set(true);
    await act(async () => release());
    pushDataModel([paginationState(1)]);
    cover.setAddress(false);
    popTo(conversation);
    cover.set(false);

    await waitFor(() => expect(pushState).toHaveBeenCalledTimes(2));
    expect(window.history.state).toEqual({
      converseSearch: {surfaceId: SURFACE_ID, snapshot: {query: '', page: 1, pageSize: 12}},
    });
  });

  it('adds an entry for the next search after a restore fails', async () => {
    const pushState = vi.spyOn(window.history, 'pushState');
    const {lastAction, pushDataModel} = mountSearch(() => Promise.reject(new Error('429')));
    await waitFor(() => expect(pushState).toHaveBeenCalledTimes(1));

    popTo({converseSearch: {surfaceId: SURFACE_ID, snapshot: {query: '', page: 3, pageSize: 12}}});
    await waitFor(() => expect(lastAction()?.name).toBe('restoreState'));
    pushDataModel([paginationState(2)]);

    await waitFor(() => expect(pushState).toHaveBeenCalledTimes(2));
  });
});
