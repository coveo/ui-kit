import {LitElement, nothing, type PropertyValues} from 'lit';
import {customElement, property, state} from 'lit/decorators.js';
import '@/src/components/common/atomic-component-error/atomic-component-error.js';
import {errorGuard} from '@/src/decorators/error-guard';
import type {LitElementWithError} from '@/src/decorators/types';
import {dispatchCommerceFacetOptionEvent} from '../atomic-commerce-facet-options/facet-option-event';

/**
 * The `atomic-commerce-facet-display-mode` component sets how a regular commerce facet displays its values.
 * Place it inside an `atomic-commerce-facet-options` component.
 *
 * @example
 * ```html
 * <atomic-commerce-facet-options field="cat_size">
 *   <atomic-commerce-facet-display-mode mode="box"></atomic-commerce-facet-display-mode>
 * </atomic-commerce-facet-options>
 * ```
 */
@customElement('atomic-commerce-facet-display-mode')
export class AtomicCommerceFacetDisplayMode extends LitElement implements LitElementWithError {
  /**
   * How the facet displays its values:
   *
   * * `checkbox`: a list of checkboxes, to select several values.
   * * `link`: a list of links, to select one value at a time.
   * * `box`: a grid of boxes, to select several values.
   */
  @property({reflect: true}) mode: 'checkbox' | 'link' | 'box' = 'checkbox';

  @state() public error!: Error;

  updated(changed: PropertyValues<this>) {
    if (changed.has('mode')) {
      dispatchCommerceFacetOptionEvent({displayValuesAs: this.mode}, this).catch((error) => {
        this.error = error as Error;
      });
    }
  }

  @errorGuard()
  render() {
    return nothing;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'atomic-commerce-facet-display-mode': AtomicCommerceFacetDisplayMode;
  }
}
