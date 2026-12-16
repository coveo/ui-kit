import type {CommerceSearchAction} from '@coveo/converse-schema';
import {useLatestWhenFree} from '../../../../demo-schema-react/src/a2ui/session-request.js';
import {
  snapshotOf,
  type SearchDataModel,
  type SearchSurface,
} from '../../../../demo-schema-react/src/a2ui/CommerceSearch/use-search-history.js';
import {useReturnedVisit} from './returned-visit.js';

/**
 * When the shopper returns to this search with Back, sends `restoreState` with the search the
 * surface shows, its facets and sort included: the server runs it again and makes this surface
 * the one the assistant answers about. Sent once the session is free, and built then, so it
 * includes the answer of an action that was in flight when the shopper left.
 */
export function useRestoreOnReturn(
  surface: SearchSurface | undefined,
  dataModel: SearchDataModel | undefined,
  dispatch: (action: CommerceSearchAction) => Promise<void>
): void {
  const returned = useReturnedVisit();

  useLatestWhenFree(returned, () => {
    const snapshot = surface && dataModel ? snapshotOf(surface, dataModel) : undefined;
    if (snapshot) {
      void dispatch({event: {name: 'restoreState', context: snapshot}});
    }
  });
}
