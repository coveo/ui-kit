import {useCallback, useEffect, useMemo, useRef, useState, type ReactNode} from 'react';
import {createComponentImplementation} from '@a2ui/react';
import type {ResolvedChildRef} from '@a2ui/web_core';
import {QuerySuggestionsPropsSchema} from '@coveo/thermidor-schema/zod3';
import type {
  SuggestionItem,
  SuggestionRowPresentation,
  SuggestionSection,
} from '../../components/SuggestionsDropdown/index.js';
import {useDebouncedValue} from '../../hooks/use-debounced-value.js';
import {useSearchBoxQuery} from '../SearchBox/search-box-context.js';
import {
  useConcurrentInFlight,
  useDispatchOutcome,
  useLatestWhenFree,
  useSessionBusy,
  useSurfaceLocked,
  type NodeAction,
} from '../session-request.js';
import {useRecentQueryEdits} from './use-recent-query-edits.js';
import {QuerySuggestionRowContext} from './query-suggestion-row.js';
import styles from './QuerySuggestions.module.css';

/** How long typing must pause before the query is sent with `fetchSuggestions`. */
export const SUGGESTIONS_DEBOUNCE_MS = 150;

type Row = string | ResolvedChildRef;

/** A row's node id and item path, for a static or a templated child. */
const rowRef = (row: Row | undefined) =>
  row === undefined
    ? undefined
    : typeof row === 'string'
      ? {id: row}
      : {id: row.id, basePath: row.basePath};

/**
 * A2-UI component for `QuerySuggestions`: the session's recent queries, under "Recent searches",
 * above the completions of its `SearchBox`'s query, each drawn by its row component
 * (`RecentQuery`, `QueryCompletion`) in the search box dropdown. The typed query is written to the
 * `inputQuery` binding and sent with the `fetchSuggestions` Action once typing pauses, and an empty
 * one while the input has the focus. It waits for the session to be free unless the producer
 * announces `fetchSuggestions` as concurrent (ADR-020).
 */
export const QuerySuggestions = createComponentImplementation(
  {name: 'QuerySuggestions', schema: QuerySuggestionsPropsSchema},
  // TODO(a2ui-react context): `context` is deprecated in @a2ui/react 0.16; it is read here only for
  // the surface and node ids the session's concurrency check takes.
  ({props, context, buildChild}) => {
    const {query, submitted, focused, showSuggestions} = useSearchBoxQuery();
    const locked = useSurfaceLocked();
    const busy = useSessionBusy();
    const typed = query.trim() ? query : '';
    const debouncedQuery = useDebouncedValue(typed, SUGGESTIONS_DEBOUNCE_MS);

    const edits = useRecentQueryEdits();
    const {answered, hide, refreshed, announcement} = edits;

    // Each RecentQuery row registers its own removeRecentQuery Action, under its query.
    const removals = useRef(new Map<string, () => unknown>());
    const register = useCallback((query: string, send: () => unknown) => {
      const key = query.toLowerCase();
      removals.current.set(key, send);
      return () => {
        if (removals.current.get(key) === send) {
          removals.current.delete(key);
        }
      };
    }, []);
    const editsRemove = edits.remove;
    const editsClear = edits.clear;
    const remove = useCallback(
      (query: string) => editsRemove(query, removals.current.get(query.toLowerCase())),
      [editsRemove]
    );
    const clearRecentQueries = props.clearRecentQueries;
    const clear = useCallback(
      () => editsClear(() => clearRecentQueries?.()),
      [editsClear, clearRecentQueries]
    );

    // The answer for the empty input goes stale once the shopper leaves it, as a search may follow:
    // it shows again only once an answer fetched since then settles.
    const emptyShown = focused && !submitted;
    const [wasEmptyShown, setWasEmptyShown] = useState(emptyShown);
    const [emptyEpoch, setEmptyEpoch] = useState(0);
    const [freshEmptyEpoch, setFreshEmptyEpoch] = useState<number>();
    if (emptyShown !== wasEmptyShown) {
      setWasEmptyShown(emptyShown);
      if (!emptyShown) {
        setEmptyEpoch(emptyEpoch + 1);
      }
    }

    // Sent once typing pauses, so the text typed before a submit is not sent after it. A request
    // that locks the surface, such as a prompt's turn, holds it back even when the producer answers
    // suggestions beside it: the turn may change the recent queries, so the query goes out when
    // it ends, and again if it was sent before it.
    const wanted = !submitted && !locked && debouncedQuery === typed && (typed !== '' || focused);
    const epoch = debouncedQuery === '' ? emptyEpoch : undefined;
    const request = useMemo(
      () => (wanted ? {query: debouncedQuery, answered, epoch} : undefined),
      [wanted, debouncedQuery, answered, epoch]
    );
    const surfaceId = context.dataContext.surface?.id;
    const nodeId = context.componentModel.id;
    const suggestions = useMemo<NodeAction | undefined>(
      () =>
        surfaceId === undefined
          ? undefined
          : {surfaceId, sourceComponentId: nodeId, name: 'fetchSuggestions'},
      [surfaceId, nodeId]
    );
    // A concurrent suggestion is not the session's request: the session lists it apart.
    const suggestionsInFlight = useConcurrentInFlight(suggestions);
    const dispatchOutcome = useDispatchOutcome();
    useLatestWhenFree(
      request,
      (latest) => {
        const send = () => {
          props.setInputQuery(latest.query);
          return props.fetchSuggestions?.();
        };
        // Only an applied suggestion refreshes the lists: a superseded one leaves that to the
        // dispatch that took over.
        void (
          suggestions === undefined
            ? Promise.resolve(send()).then(() => 'applied')
            : dispatchOutcome(suggestions, send)
        ).then((outcome) => {
          if (outcome !== 'applied') {
            return;
          }
          if (latest.epoch !== undefined) {
            setFreshEmptyEpoch(latest.epoch);
          }
          refreshed(latest.answered);
        });
      },
      suggestions
    );

    const discarding = submitted || (typed === '' && props.answeredQuery !== '');
    const [discardedQuery, setDiscardedQuery] = useState<string>();
    if (discarding && discardedQuery !== props.answeredQuery) {
      setDiscardedQuery(props.answeredQuery);
    }

    const awaitingNewer = busy || suggestionsInFlight || debouncedQuery !== typed;
    // The answer for the empty input never stands in for typed text, which it does not filter.
    const current =
      typed === ''
        ? props.answeredQuery === '' && freshEmptyEpoch === emptyEpoch
        : props.answeredQuery !== '' &&
          (props.answeredQuery === typed ||
            (awaitingNewer && props.answeredQuery !== discardedQuery));
    const visible = !submitted && (typed !== '' || focused) && !locked && current;
    // Every replay of the stream rebuilds the lists, so the dropdown follows their entries. Each
    // entry pairs an item with the row its template draws for it.
    const shownRecent = new Set(
      visible ? hide(props.recentQueries.map(({query}) => query)).map((q) => q.toLowerCase()) : []
    );
    const recentEntries = visible
      ? props.recentQueries.flatMap(({query}, index) =>
          shownRecent.has(query.toLowerCase())
            ? [{label: query, row: rowRef(props.recentQueryRows?.[index])}]
            : []
        )
      : [];
    const completionEntries = visible
      ? props.completions.map(({expression}, index) => ({
          label: expression,
          row: rowRef(props.completionRows?.[index]),
        }))
      : [];
    const entriesKey = JSON.stringify([recentEntries, completionEntries]);
    // The dropdown draws the rows while the search box renders; it builds them with the latest
    // `buildChild`.
    const buildChildRef = useRef(buildChild);
    useEffect(() => {
      buildChildRef.current = buildChild;
    });
    const sections = useMemo<SuggestionSection[]>(() => {
      type Entry = {label: string; row?: {id: string; basePath?: string}};
      const [recent, completions] = JSON.parse(entriesKey) as [Entry[], Entry[]];
      const drawn = (item: SuggestionItem, row: Entry['row'], withRegister: boolean) =>
        row === undefined
          ? item
          : {
              ...item,
              render: (presentation: SuggestionRowPresentation): ReactNode => (
                <QuerySuggestionRowContext.Provider
                  value={{presentation, item, register: withRegister ? register : undefined}}
                >
                  {buildChildRef.current(row.id, row.basePath)}
                </QuerySuggestionRowContext.Provider>
              ),
            };
      const all: SuggestionSection[] = [
        {
          id: 'recent',
          title: 'Recent searches',
          icon: 'history',
          items: recent.map(({label, row}, index) =>
            drawn({id: `recent-${index}`, label, completes: props.answeredQuery}, row, true)
          ),
          action: {label: 'Clear', ariaLabel: 'Clear recent searches', onClick: clear},
          removal: {
            ariaLabel: ({label}) => `Remove ${label} from recent searches`,
            onRemove: ({label}) => remove(label),
          },
        },
        {
          id: 'search',
          title: 'Query suggestions',
          icon: 'search',
          items: completions.map(({label, row}, index) =>
            drawn({id: `completion-${index}`, label, highlight: props.answeredQuery}, row, false)
          ),
        },
      ];
      return all.filter(({items}) => items.length > 0);
    }, [entriesKey, props.answeredQuery, clear, remove, register]);

    useEffect(() => showSuggestions(sections), [showSuggestions, sections]);
    useEffect(() => () => showSuggestions([]), [showSuggestions]);

    return (
      <div role="status" className={styles.announcement}>
        {announcement}
      </div>
    );
  }
);
