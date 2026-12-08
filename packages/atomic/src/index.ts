export type {i18n} from 'i18next';

import type * as _Components from './components/index.js';

export type {CommerceBindings} from './components/commerce/atomic-commerce-interface/atomic-commerce-interface';
export type {SelectChildProductEventArgs} from './components/commerce/atomic-product-children/select-child-product-event';
export {
  fetchProductContext,
  /** @deprecated Use `fetchProductContext` instead. */
  fetchProductContext as productContext,
} from './components/commerce/product-template-component-utils/context/fetch-product-context';
export {
  fetchResultContext,
  /** @deprecated Use `fetchResultContext` instead. */
  fetchResultContext as resultContext,
} from './components/search/result-template-component-utils/context/fetch-result-context';
export type {PopoverChildFacet} from './components/common/facets/popover/popover-type';
export type {RedirectionPayload} from './components/common/search-box/redirection-payload';
export {dispatchSearchBoxSuggestionsEvent} from './components/common/suggestions/suggestions-events';
export type {
  SearchBoxSuggestionElement,
  SearchBoxSuggestions,
  SearchBoxSuggestionsBindings,
  SearchBoxSuggestionsEvent,
} from './components/common/suggestions/suggestions-types';
export {
  elementHasNoQuery,
  elementHasQuery,
} from './components/common/suggestions/suggestions-utils';
export type {RecsBindings} from './components/recommendations/atomic-recs-interface/atomic-recs-interface';
export type {Bindings} from './components/search/atomic-search-interface/atomic-search-interface';
export {atomicVersion, defineCustomElements, headlessVersion} from './loader.js';
export {
  fetchBindings as initializeBindings,
  MissingInterfaceParentError,
} from './utils/initialization-common-utils';
export {bindLogDocumentOpenOnResult} from './utils/result-utils';
export type {_Components as Components};
