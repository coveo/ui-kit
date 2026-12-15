import {buildCustomEvent} from '@/src/utils/event-utils';
import type {CommerceFacetOptions} from '../atomic-commerce-interface/store';

export const COMMERCE_FACET_OPTION_EVENT = 'atomic/commerceFacetOption';

/**
 * Sends options to the `atomic-commerce-facet-options` parent of `element`.
 * Throws when no such parent handles them.
 */
export const dispatchCommerceFacetOptionEvent = async (
  options: CommerceFacetOptions,
  element: Element
) => {
  const parent = element.parentElement;
  if (parent?.tagName.toLowerCase() === 'atomic-commerce-facet-options') {
    await customElements.whenDefined('atomic-commerce-facet-options');
  }
  const handled = !element.dispatchEvent(buildCustomEvent(COMMERCE_FACET_OPTION_EVENT, options));
  if (!handled) {
    throw new Error(
      `The "${element.tagName.toLowerCase()}" component must be a child of an "atomic-commerce-facet-options" component.`
    );
  }
};
