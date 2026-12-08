import {useContext, useEffect} from 'react';
import {createComponentImplementation} from '@a2ui/react';
import {RecentQueryPropsSchema} from '@coveo/thermidor-schema/zod3';
import {SuggestionItemRow} from '../../components/SuggestionsDropdown/index.js';
import {QuerySuggestionRowContext} from '../QuerySuggestions/query-suggestion-row.js';

/**
 * A2-UI component for one recent query, drawn from `QuerySuggestions`' `recentQueryRows` template
 * as an option of the search box dropdown. `query` is bound to the row's item, and
 * `removeRecentQuery` is an Action the producer wrote with that query as its context; the row
 * registers it with `QuerySuggestions`, which hides the query at once and sends it when free.
 */
export const RecentQuery = createComponentImplementation(
  {name: 'RecentQuery', schema: RecentQueryPropsSchema},
  ({props}) => {
    const row = useContext(QuerySuggestionRowContext);
    const {query, removeRecentQuery} = props;
    const register = row?.register;
    useEffect(
      () => (register && query ? register(query, () => removeRecentQuery?.()) : undefined),
      [register, query, removeRecentQuery]
    );
    if (!row || !query) {
      return null;
    }
    return <SuggestionItemRow {...row.presentation} item={{...row.item, label: query}} />;
  }
);
