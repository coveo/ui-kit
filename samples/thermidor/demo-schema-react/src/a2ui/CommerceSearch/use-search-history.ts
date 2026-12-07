import {useContext, useEffect, useRef, useState} from 'react';
import type {CommerceSearchAction, RestoreStatePayload} from '@coveo/thermidor-schema';
import {
  useActionError,
  useLatestWhenFree,
  useSessionBusy,
  useSurfaceActionInFlight,
} from '../session-request.js';
import {EarlierTurnContext, RestoredSurfacesContext} from '../surface-controls.js';
import {buildRestoreSnapshot} from './restore-snapshot.js';
import {pageSearchHistoryRun, SearchHistoryRunContext} from './search-history-run.js';

// TODO(a2ui-react context): `context` is deprecated in @a2ui/react 0.16. Build the component
// through `view({node, buildChild})`, read `dataModel`, `componentsModel` and `id` from
// `useA2uiSurface()`, and dispatch with its `dispatchAction(action, node.componentId)`.
/** The part of a renderer component context that the search history reads. */
export interface SearchSurfaceContext {
  componentModel: {id: string};
  dataContext: {
    surface?: {id: string};
    dataModel: {
      get(path: string): unknown;
      subscribe(path: string, onChange: () => void): {unsubscribe(): void};
    };
  };
  surfaceComponents: {entries: Iterable<[string, {type: string}]>};
  dispatchAction(action: CommerceSearchAction): Promise<void>;
}

/**
 * What to do with the answer of this surface's action in flight: replace the entry a restore
 * restored, or leave the history alone once the shopper has moved to another entry.
 */
type RestoreAnswer = 'replace' | 'ignore';

function snapshotOf(context: SearchSurfaceContext): RestoreStatePayload | undefined {
  const nodes = Array.from(context.surfaceComponents.entries, ([id, {type}]) => ({id, type}));
  return buildRestoreSnapshot(nodes, (id) => context.dataContext.dataModel.get(`/state/${id}`));
}

/**
 * Keeps the browser history in step with the latest turn's commerce-search surface, through the
 * page's {@link SearchHistoryRun}: the surface's first search takes over the run's first entry,
 * each search it settles on after that adds an entry, and going back or forward to one of its
 * entries restores that search with `restoreState`. Back and Forward therefore move only through
 * the searches of this surface, and Back from its first search leaves the page. A surface of an
 * earlier turn gives the run up, since Agent Gateway answers only the latest search surface it
 * showed and restoring an earlier one would leave the latest one failing every action. A
 * `readOnly` surface, which the session refuses every action of, keeps no history either.
 */
export function useSearchHistory(context: SearchSurfaceContext): void {
  const restored = useContext(RestoredSurfacesContext);
  const earlier = useContext(EarlierTurnContext);
  const run = useContext(SearchHistoryRunContext) ?? pageSearchHistoryRun();
  // A context built from a bare data model has no surface, so it keeps no history.
  const surfaceId = restored || earlier ? '' : (context.dataContext.surface?.id ?? '');
  const busy = useSessionBusy();
  // The last search recorded, so that a surface mounted again claims the run back.
  const recorded = useRef<RestoreStatePayload | undefined>(undefined);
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
    const subscription = context.dataContext.dataModel.subscribe('/state', () =>
      setStateVersion((version) => version + 1)
    );
    return () => subscription.unsubscribe();
  }, [context]);

  useEffect(() => {
    if (!surfaceId || busy || stateVersion === recordedVersion.current) {
      return;
    }
    recordedVersion.current = stateVersion;
    const snapshot = snapshotOf(context);
    if (!snapshot || pendingRestore) {
      return;
    }
    const answer = restoreAnswer.current;
    restoreAnswer.current = undefined;
    if (answer === 'ignore') {
      return;
    }
    if (!recorded.current) {
      run.claim(surfaceId, snapshot);
    } else if (answer === 'replace') {
      run.replace(surfaceId, snapshot);
    } else {
      run.record(surfaceId, snapshot);
    }
    recorded.current = snapshot;
  }, [run, busy, stateVersion, context, surfaceId, pendingRestore]);

  useEffect(() => {
    if (!surfaceId) {
      return;
    }
    if (recorded.current) {
      run.claim(surfaceId, recorded.current);
    }
    return () => run.release(surfaceId);
  }, [run, surfaceId]);

  useEffect(
    () =>
      run.subscribe((entry) => {
        if (actionInFlight) {
          restoreAnswer.current = 'ignore';
        }
        setPendingRestore(surfaceId && entry?.surfaceId === surfaceId ? entry.snapshot : undefined);
      }),
    [run, surfaceId, actionInFlight]
  );

  useLatestWhenFree(pendingRestore, (snapshot) => {
    restoreAnswer.current = 'replace';
    setPendingRestore(undefined);
    void context.dispatchAction({event: {name: 'restoreState', context: snapshot}});
  });
}
