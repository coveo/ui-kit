import type {
  ActionError,
  ComponentActionNames,
  Session,
  SessionRequest,
  SessionSnapshot,
} from '@coveo/converse';
import type {ComponentContractsSchema} from '@coveo/converse-schema/zod3';

/** What the glue needs from a `@coveo/converse` session. */
export type SessionSource = Pick<Session, 'subscribe' | 'getSnapshot' | 'dispatchAction'> &
  Partial<Pick<Session, 'isConcurrent'>>;

type ActionNames = ComponentActionNames<typeof ComponentContractsSchema>;

/** Facet searches and typing in the search box keep the surface usable. */
const NON_BLOCKING_ACTIONS: ActionNames = {
  CategoryFacet: ['clearSearch', 'search', 'showMoreSearchResults'],
  QuerySuggestions: ['fetchSuggestions', 'clearRecentQueries', 'removeRecentQuery'],
  RegularFacet: ['clearSearch', 'search', 'showMoreSearchResults'],
};

/** A failed suggestion only leaves the search box as it was. */
const SILENT_FAILURES: ActionNames = {
  QuerySuggestions: ['fetchSuggestions', 'clearRecentQueries', 'removeRecentQuery'],
};

function lists(actions: ActionNames, {component, name}: {component: string; name: string}) {
  const byComponent: Partial<Record<string, readonly string[]>> = actions;
  return byComponent[component]?.includes(name) ?? false;
}

/** Whether a request locks the active surface: every one but a facet search and the like. */
export function isBlocking(request: SessionRequest | undefined): boolean {
  return (
    request !== undefined && !(request.kind === 'action' && lists(NON_BLOCKING_ACTIONS, request))
  );
}

/** The last failed action, unless it is one that fails silently. */
export function reportedActionError(snapshot: SessionSnapshot): ActionError | undefined {
  const {actionError} = snapshot;
  return actionError && !lists(SILENT_FAILURES, actionError) ? actionError : undefined;
}

/**
 * Resolves once the session has no request in flight, or at once when it sends `action` beside its
 * request (`session.isConcurrent`).
 */
export function whenFree(
  session: SessionSource,
  action?: {surfaceId: string; name: string}
): Promise<void> {
  return new Promise((resolve) => {
    let unsubscribe: (() => void) | undefined;
    const settle = () => {
      const free =
        session.getSnapshot().request === undefined ||
        (action !== undefined && session.isConcurrent?.(action) === true);
      if (free) {
        unsubscribe?.();
        unsubscribe = () => {};
        resolve();
      }
    };
    settle();
    unsubscribe ??= session.subscribe(settle);
  });
}
