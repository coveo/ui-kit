import type {i18n} from 'i18next';
import {html} from 'lit';
import {classMap} from 'lit/directives/class-map.js';
import {ifDefined} from 'lit/directives/if-defined.js';
import {isMacOS} from '@/src/utils/device-utils';
import type {FunctionalComponent} from '@/src/utils/functional-component-utils';
import type {SearchBoxSuggestionElement} from './suggestions-types';

export interface SearchBoxSuggestionProps {
  i18n: i18n;
  id: string;
  suggestion: SearchBoxSuggestionElement;
  isSelected: boolean;
  side: 'left' | 'right';
  index: number;
  lastIndex: number;
  isDoubleList: boolean;
  onClick: (e: Event) => void;
  onMouseEnter: (e: Event) => void;
}

const getAriaLabel = (
  {i18n, suggestion, side, index, lastIndex, isDoubleList}: SearchBoxSuggestionProps,
  isButton: boolean
) => {
  const contentLabel = suggestion.ariaLabel ?? suggestion.query ?? i18n.t('no-title');
  const label =
    isMacOS() && isButton
      ? i18n.t('search-suggestion-button', {
          label: contentLabel,
          interpolation: {escapeValue: false},
        })
      : contentLabel;
  const position = index + 1;
  const count = lastIndex + 1;

  if (!isDoubleList) {
    return i18n.t('search-suggestion-single-list', {
      label,
      position,
      count,
      interpolation: {escapeValue: false},
    });
  }

  return i18n.t('search-suggestion-double-list', {
    label,
    position,
    count,
    side: i18n.t(side === 'left' ? 'left' : 'right'),
    interpolation: {escapeValue: false},
  });
};

/**
 * Renders a search box suggestion around its `content` element. The suggestion manager moves between the wrappers,
 * then to the suggestion inside the wrapper.
 */
export const renderSearchBoxSuggestion: FunctionalComponent<SearchBoxSuggestionProps> = ({
  props,
}) => {
  const {id, suggestion, isSelected, onClick, onMouseEnter} = props;
  const isButton = !!(suggestion.onSelect || suggestion.query);
  const part = [
    'suggestion',
    isSelected && 'active-suggestion',
    suggestion.query && 'suggestion-with-query',
    suggestion.part,
  ]
    .filter(Boolean)
    .join(' ');
  const classes = classMap({
    'text-neutral-dark flex min-h-10 cursor-pointer items-center px-4 text-left': true,
    'bg-neutral-light': isSelected,
  });
  const ariaLabel = getAriaLabel(props, isButton);

  return html`<div class="contents">
    ${
      isButton
        ? html`<div
            id=${id}
            part=${part}
            class=${classes}
            aria-label=${ariaLabel}
            data-query=${ifDefined(suggestion.query)}
            @mousedown=${(e: Event) => e.preventDefault()}
            @click=${onClick}
            @mouseenter=${onMouseEnter}
          >
            ${suggestion.content}
          </div>`
        : html`<span id=${id} part=${part} class=${classes} aria-label=${ariaLabel}
            >${suggestion.content}</span
          >`
    }
  </div>`;
};
