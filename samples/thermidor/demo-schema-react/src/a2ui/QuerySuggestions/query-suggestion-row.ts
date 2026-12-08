import {createContext} from 'react';
import type {
  SuggestionItem,
  SuggestionRowPresentation,
} from '../../components/SuggestionsDropdown/index.js';

/**
 * What `QuerySuggestions` hands a row it draws in the search box dropdown: the option's state and
 * handlers, the item the dropdown selects, and, for a recent query, where the row registers its
 * own `removeRecentQuery` Action, which the dropdown's remove button and Shift+Delete call.
 */
export interface QuerySuggestionRow {
  presentation: SuggestionRowPresentation;
  item: SuggestionItem;
  register?: (query: string, send: () => unknown) => () => void;
}

export const QuerySuggestionRowContext = createContext<QuerySuggestionRow | undefined>(undefined);
