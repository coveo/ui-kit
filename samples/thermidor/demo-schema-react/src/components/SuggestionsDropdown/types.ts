import type {ReactNode} from 'react';

/** What the dropdown hands an item that draws itself: its option's state and handlers. */
export interface SuggestionRowPresentation {
  icon: SuggestionIconType;
  isActive: boolean;
  onSelect: () => void;
  onHover?: () => void;
  id: string;
  onRemove?: () => void;
  removeLabel?: string;
  describedBy?: string;
}

export interface SuggestionItem {
  id: string;
  label: string;
  /** Bolded wherever it starts a word in `label`. */
  highlight?: string;
  /** Bolds what follows it in `label`, when `label` starts with it. */
  completes?: string;
  subtitle?: string;
  /** Draws the option itself, such as an A2-UI row component, instead of the default row. */
  render?: (presentation: SuggestionRowPresentation) => ReactNode;
}

export type SuggestionIconType = 'search' | 'sparkle' | 'settings' | 'history';

/** An option drawn in a section's header, such as one clearing its items. */
export interface SuggestionSectionAction {
  label: string;
  ariaLabel: string;
  onClick: () => void;
}

/** Removes one item, with its remove button or with Shift+Delete while it is highlighted. */
interface SuggestionRemoval {
  /** The accessible name of the item's remove button. */
  ariaLabel: (item: SuggestionItem) => string;
  onRemove: (item: SuggestionItem) => void;
}

export interface SuggestionSection {
  id: string;
  title: string;
  icon: SuggestionIconType;
  items: SuggestionItem[];
  action?: SuggestionSectionAction;
  removal?: SuggestionRemoval;
}

export type SuggestionsPlacement = 'below' | 'above';
