import {Fragment} from 'react';

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Renders a facet search result with the occurrences of the facet search query marked. The query
 * matches as plain text, and React escapes the result: neither can inject markup.
 */
export default function HighlightedText({text, query}: {text: string; query: string}) {
  if (query === '') {
    return text;
  }

  return text
    .split(new RegExp(`(${escapeRegExp(query)})`, 'gi'))
    .map((part, index) =>
      index % 2 === 1 ? <mark key={index}>{part}</mark> : <Fragment key={index}>{part}</Fragment>
    );
}
