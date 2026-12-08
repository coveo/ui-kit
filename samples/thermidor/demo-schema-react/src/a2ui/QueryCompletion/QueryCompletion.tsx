import {useContext} from 'react';
import {createComponentImplementation} from '@a2ui/react';
import {QueryCompletionPropsSchema} from '@coveo/thermidor-schema/zod3';
import {SuggestionItemRow} from '../../components/SuggestionsDropdown/index.js';
import {QuerySuggestionRowContext} from '../QuerySuggestions/query-suggestion-row.js';

/**
 * A2-UI component for one query completion, drawn from `QuerySuggestions`' `completionRows`
 * template as an option of the search box dropdown. `expression` is bound to the row's item.
 */
export const QueryCompletion = createComponentImplementation(
  {name: 'QueryCompletion', schema: QueryCompletionPropsSchema},
  ({props}) => {
    const row = useContext(QuerySuggestionRowContext);
    if (!row || !props.expression) {
      return null;
    }
    return (
      <SuggestionItemRow {...row.presentation} item={{...row.item, label: props.expression}} />
    );
  }
);
