import {useContext, useEffect, useRef, useState} from 'react';
import type {CommerceSearchAction, RestoreStatePayload} from '@coveo/converse-schema';
import {
  useActionError,
  useLatestWhenFree,
  useSessionBusy,
  useSurfaceActionInFlight,
} from '../session-request.js';
import {
  CoveredSurfacesContext,
  CoveringAddressContext,
  EarlierTurnContext,
  RestoredSurfacesContext,
} from '../surface-controls.js';
import {buildRestoreSnapshot} from './restore-snapshot.js';

/** The data model of a surface, as far as the search history reads it. */
export interface SearchDataModel {
  get(path: string): unknown;
  subscribe(path: string, onChange: () => void): {unsubscribe(): void};
}

/** The surface whose searches the history keeps. */
export interface SearchSurface {
  id: string;
  componentsModel: {entries: Iterable<[string, {type: string}]>};
}

const HISTORY_KEY = 'converseSearch';

interface SearchHistoryEntry {
  surfaceId: string;
  snapshot: RestoreStatePayload;
}

/**
 * What to do with the answer of this surface's action in flight: replace the entry a restore
 * restored, or leave the history alone once the shopper has moved to another entry.
 */
type RestoreAnswer = 'replace' | 'ignore';

function entryOf(state: unknown): SearchHistoryEntry | undefined {
  return (state as Record<string, SearchHistoryEntry> | null)?.[HISTORY_KEY];
}

/**
 * The search the surface shows, as `restoreState` sends it.
 *
 * @public `demo-multi-surface-react` imports it through a relative path.
 */
export function snapshotOf(
  surface: SearchSurface,
  dataModel: SearchDataModel
): RestoreStatePayload | undefined {
  const nodes = Array.from(surface.componentsModel.entries, ([id, {type}]) => ({id, type}));
  return buildRestoreSnapshot(nodes, (id) => dataModel.get(`/state/${id}`));
}

/**
 * Keeps the browser history in step with a commerce-search surface: each search the surface
 * settles on becomes a history entry, and going back or forward to one of its entries restores
 * that search with `restoreState`. Back and forward only move through the searches of the latest
 * turn's surface: an entry another surface recorded, an earlier search's or another
 * conversation's, leaves the page as it is. A surface of an earlier turn keeps no history, since
 * Agent Gateway answers only the latest search surface it showed and restoring an earlier one
 * would leave the latest one failing every action. Nor does a `readOnly` surface, which the
 * session refuses every action of.
 *
 * While one of the app's pages, such as a product's page, covers the surface, the browser history
 * is that page's: a search the surface settles on meanwhile becomes an entry once it shows again,
 * and going back or forward to or from that page leaves the search as it is.
 *
 * `dispatch` sends an action to the surface, as sent by the component that keeps the history.
 */
export function useSearchHistory(
  surface: SearchSurface | undefined,
  dataModel: SearchDataModel | undefined,
  dispatch: (action: CommerceSearchAction) => Promise<void>
): void {
  const restored = useContext(RestoredSurfacesContext);
  const earlier = useContext(EarlierTurnContext);
  const covered = useContext(CoveredSurfacesContext);
  const coversAddress = useContext(CoveringAddressContext);
  const surfaceId = restored || earlier || !surface ? '' : surface.id;
  const busy = useSessionBusy();
  // The surface may hold its state before it mounts, so its first render counts as a change.
  const [stateVersion, setStateVersion] = useState(1);
  const recordedVersion = useRef(0);
  // A restore's answer replaces the entry it restored instead of pushing a new one, so the entries
  // ahead of it stay reachable with forward.
  const restoreAnswer = useRef<RestoreAnswer | undefined>(undefined);
  const [pendingRestore, setPendingRestore] = useState<RestoreStatePayload>();
  const actionError = useActionError(surfaceId);
  const actionInFlight = useSurfaceActionInFlight(surfaceId);

  useEffect(() => {
    if (actionError) {
      restoreAnswer.current = undefined;
    }
  }, [actionError]);

  useEffect(() => {
    const subscription = dataModel?.subscribe('/state', () =>
      setStateVersion((version) => version + 1)
    );
    return () => subscription?.unsubscribe();
  }, [dataModel]);

  useEffect(() => {
    if (
      !surface ||
      !dataModel ||
      !surfaceId ||
      busy ||
      covered ||
      stateVersion === recordedVersion.current
    ) {
      return;
    }
    recordedVersion.current = stateVersion;
    const snapshot = snapshotOf(surface, dataModel);
    if (!snapshot) {
      return;
    }
    const current = entryOf(window.history.state);
    if (
      current?.surfaceId === surfaceId &&
      JSON.stringify(current.snapshot) === JSON.stringify(snapshot)
    ) {
      restoreAnswer.current = undefined;
      return;
    }
    if (pendingRestore) {
      return;
    }
    const answer = restoreAnswer.current;
    restoreAnswer.current = undefined;
    if (answer === 'ignore') {
      return;
    }
    const entry = {[HISTORY_KEY]: {surfaceId, snapshot}};
    if (answer === 'replace') {
      window.history.replaceState(entry, '');
    } else {
      window.history.pushState(entry, '');
    }
  }, [busy, covered, stateVersion, surface, dataModel, surfaceId, pendingRestore]);

  useEffect(() => {
    const onPopState = (event: PopStateEvent) => {
      // Going back or forward from or to a page that covers the surface, such as a product's page.
      if (covered || coversAddress()) {
        return;
      }
      const entry = entryOf(event.state);
      if (actionInFlight) {
        restoreAnswer.current = 'ignore';
      }
      setPendingRestore(entry?.surfaceId === surfaceId ? entry.snapshot : undefined);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [surfaceId, actionInFlight, covered, coversAddress]);

  useLatestWhenFree(pendingRestore, (snapshot) => {
    restoreAnswer.current = 'replace';
    setPendingRestore(undefined);
    void dispatch({event: {name: 'restoreState', context: snapshot}});
  });
}
