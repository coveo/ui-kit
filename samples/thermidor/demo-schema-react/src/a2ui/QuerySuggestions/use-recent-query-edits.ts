import {useCallback, useRef, useState} from 'react';
import {useLatestWhenFree} from '../session-request.js';

/** An edit and the Action that sends it: the row's own `removeRecentQuery`, or `clearRecentQueries`. */
type RecentQueryEdit =
  | {name: 'clearRecentQueries'; send: () => unknown}
  | {name: 'removeRecentQuery'; query: string; send?: () => unknown};

interface PendingEdit {
  edit: RecentQueryEdit;
  /** The `answered` count the session's answer to the edit brought. */
  answeredAs?: number;
}

export interface RecentQueryEdits {
  /** How many edits the session has answered; suggestions fetched after one show its effect. */
  answered: number;
  /** `queries` without those an edit hides. */
  hide: (queries: readonly string[]) => string[];
  remove: (query: string, send?: () => unknown) => void;
  clear: (send: () => unknown) => void;
  /** Shows again what the edits answered by `answered` hid, once suggestions fetched then settle. */
  refreshed: (answered: number) => void;
  /** What the last edit did, for screen readers. */
  announcement: string;
}

/**
 * Removes recent queries, or clears them, through each edit's Action. A removal calls its row's
 * Action at once, since the row's context resolves against the item the row draws now, and the
 * session holds it until it is free; a clear waits for the session to be free. An edit hides its
 * queries at once, until suggestions fetched after its answer settle.
 */
export function useRecentQueryEdits(): RecentQueryEdits {
  const [edits, setEdits] = useState<PendingEdit[]>([]);
  const [answered, setAnswered] = useState(0);
  const [announcements, setAnnouncements] = useState({text: '', count: 0});
  const answeredRef = useRef(0);

  const sendEdit = useCallback((pending: PendingEdit) => {
    void Promise.resolve(pending.edit.send?.()).then(() => {
      const answeredAs = ++answeredRef.current;
      setEdits((current) =>
        current.map((edit) => (edit === pending ? {...pending, answeredAs} : edit))
      );
      setAnswered(answeredAs);
    });
  }, []);

  useLatestWhenFree(
    edits.find(
      ({edit, answeredAs}) => edit.name === 'clearRecentQueries' && answeredAs === undefined
    ),
    sendEdit
  );

  const hide = (queries: readonly string[]) => {
    if (edits.some(({edit}) => edit.name === 'clearRecentQueries')) {
      return [];
    }
    const removed = new Set(
      edits.flatMap(({edit}) =>
        edit.name === 'removeRecentQuery' ? [edit.query.toLowerCase()] : []
      )
    );
    return queries.filter((query) => !removed.has(query.toLowerCase()));
  };

  const announce = useCallback((text: string) => {
    setAnnouncements(({count}) => ({text, count: count + 1}));
  }, []);

  const remove = useCallback(
    (query: string, send?: () => unknown) => {
      const pending: PendingEdit = {edit: {name: 'removeRecentQuery', query, send}};
      setEdits((current) => [...current, pending]);
      sendEdit(pending);
      announce(`${query} removed from recent searches.`);
    },
    [announce, sendEdit]
  );

  const clear = useCallback(
    (send: () => unknown) => {
      setEdits((current) => [...current, {edit: {name: 'clearRecentQueries', send}}]);
      announce('Recent searches cleared.');
    },
    [announce]
  );

  const refreshed = useCallback((fetchedAfter: number) => {
    setEdits((current) =>
      current.filter(({answeredAs}) => answeredAs === undefined || answeredAs > fetchedAfter)
    );
  }, []);

  // A trailing no-break space on every other announcement makes a repeated one change the region.
  const announcement =
    announcements.count > 0 && announcements.count % 2 === 0
      ? `${announcements.text}\u00A0`
      : announcements.text;

  return {answered, hide, remove, clear, refreshed, announcement};
}
