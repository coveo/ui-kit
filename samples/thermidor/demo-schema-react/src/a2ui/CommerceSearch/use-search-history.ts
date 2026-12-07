import {useContext, useEffect, useRef, useState} from 'react';
import type {CommerceSearchAction, RestoreStatePayload} from '@coveo/thermidor-schema';
import {
  useActionError,
  useLatestWhenFree,
  useSessionBusy,
  useSurfaceActionInFlight,
} from '../session-request.js';
import {EarlierTurnContext, RestoredSurfacesContext} from '../surface-controls.js';
import {useCurrentConversationId} from '../../context/session.js';
import {buildRestoreSnapshot} from './restore-snapshot.js';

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

const HISTORY_KEY = 'thermidorSearch';

interface SearchHistoryEntry {
  /** The conversation that recorded the entry: the tab keeps one history for every conversation. */
  conversationId?: string;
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

function snapshotOf(context: SearchSurfaceContext): RestoreStatePayload | undefined {
  const nodes = Array.from(context.surfaceComponents.entries, ([id, {type}]) => ({id, type}));
  return buildRestoreSnapshot(nodes, (id) => context.dataContext.dataModel.get(`/state/${id}`));
}

/**
 * Keeps the browser history in step with the latest turn's commerce-search surface: each search
 * the surface settles on becomes a history entry, and going back or forward to any search entry
 * of the current conversation, one an earlier surface recorded included, restores that search on
 * this surface with `restoreState`. Agent Gateway answers only the latest search surface it
 * showed, so restoring on an earlier one would leave this one dead. Entries of another
 * conversation the tab showed are left alone. A surface of an earlier turn, or a `readOnly` one,
 * which the session refuses every action of, keeps no history.
 */
export function useSearchHistory(context: SearchSurfaceContext): void {
  const restored = useContext(RestoredSurfacesContext);
  const earlier = useContext(EarlierTurnContext);
  // A context built from a bare data model has no surface, so it keeps no history.
  const surfaceId = restored || earlier ? '' : (context.dataContext.surface?.id ?? '');
  const conversationId = useCurrentConversationId();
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
    const entry = {[HISTORY_KEY]: {conversationId, surfaceId, snapshot}};
    if (answer === 'replace') {
      window.history.replaceState(entry, '');
    } else {
      window.history.pushState(entry, '');
    }
  }, [busy, stateVersion, context, surfaceId, conversationId, pendingRestore]);

  useEffect(() => {
    const onPopState = (event: PopStateEvent) => {
      const entry = entryOf(event.state);
      if (actionInFlight) {
        restoreAnswer.current = 'ignore';
      }
      setPendingRestore(
        surfaceId && entry && entry.conversationId === conversationId ? entry.snapshot : undefined
      );
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [surfaceId, conversationId, actionInFlight]);

  useLatestWhenFree(pendingRestore, (snapshot) => {
    restoreAnswer.current = 'replace';
    setPendingRestore(undefined);
    void context.dispatchAction({event: {name: 'restoreState', context: snapshot}});
  });
}
