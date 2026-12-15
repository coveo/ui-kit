import {buildContext, type Context} from '@coveo/headless/commerce';
import {LitElement, nothing, type PropertyValues} from 'lit';
import {customElement, property, state} from 'lit/decorators.js';
import {bindings} from '@/src/decorators/bindings';
import {errorGuard} from '@/src/decorators/error-guard';
import type {InitializableComponent} from '@/src/decorators/types';
import {defaultCurrencyFormatter, type NumberFormatter} from '../../common/formats/format-common';
import type {CommerceBindings} from '../atomic-commerce-interface/atomic-commerce-interface';
import type {CommerceFacetOptions} from '../atomic-commerce-interface/store';
import {COMMERCE_FACET_OPTION_EVENT} from './facet-option-event';

/**
 * The `atomic-commerce-facet-options` component sets presentation options for the commerce facets of its `field`.
 * Commerce facets are generated from the Commerce API response, so this component is how you customize one of them.
 *
 * It only changes how a facet is displayed. What the Commerce API returns, such as which facets appear, their order, their values or their ranges, is configured in the Merchandising Hub.
 *
 * Place it anywhere inside the `atomic-commerce-interface`. It applies to the facets in `atomic-commerce-facets`, in the refine modal and in the breadbox.
 *
 * To format the values of a numeric facet, add an `atomic-format-number`, `atomic-format-currency` or `atomic-format-unit` component into this component.
 * An `atomic-format-currency` component without a `currency` uses the currency of the commerce context.
 *
 * To display the values of a regular facet as links or boxes, add an `atomic-commerce-facet-display-mode` component into this component.
 *
 * @example
 * ```html
 * <atomic-commerce-facet-options field="ec_weight">
 *   <atomic-format-unit unit="kilogram"></atomic-format-unit>
 * </atomic-commerce-facet-options>
 * ```
 */
@customElement('atomic-commerce-facet-options')
@bindings()
export class AtomicCommerceFacetOptions
  extends LitElement
  implements InitializableComponent<CommerceBindings>
{
  /**
   * The field of the facets to customize.
   */
  @property({reflect: true}) field?: string;

  @state() bindings!: CommerceBindings;
  @state() public error!: Error;

  private context?: Context;
  private options: CommerceFacetOptions = {};

  constructor() {
    super();
    this.addEventListener('atomic/numberFormat', this.setNumberFormat as EventListener);
    this.addEventListener(COMMERCE_FACET_OPTION_EVENT, this.setOption as EventListener);
  }

  public initialize() {
    this.context = buildContext(this.bindings.engine);
    this.register();
  }

  connectedCallback() {
    super.connectedCallback();
    if (this.bindings) {
      this.register();
    }
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.bindings?.store.removeFacetOptions(this);
  }

  updated(changed: PropertyValues<this>) {
    if (changed.has('field')) {
      this.register();
    }
  }

  private setNumberFormat = (event: CustomEvent<NumberFormatter>) => {
    event.preventDefault();
    event.stopPropagation();
    this.options = {
      ...this.options,
      numberFormat: this.usesContextCurrency(event.target)
        ? (value, languages) =>
            defaultCurrencyFormatter(this.context!.state.currency)(value, languages)
        : event.detail,
    };
    this.register();
  };

  private setOption = (event: CustomEvent<CommerceFacetOptions>) => {
    event.preventDefault();
    event.stopPropagation();
    this.options = {...this.options, ...event.detail};
    this.register();
  };

  private usesContextCurrency(source: EventTarget | null) {
    return (
      source instanceof Element &&
      source.tagName.toLowerCase() === 'atomic-format-currency' &&
      !source.getAttribute('currency')
    );
  }

  private register() {
    if (!this.bindings) {
      return;
    }
    if (!this.field) {
      this.error = new Error('The "atomic-commerce-facet-options" component requires a "field".');
      return;
    }
    this.bindings.store.setFacetOptions(this, this.field, this.options);
  }

  @errorGuard()
  render() {
    return nothing;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'atomic-commerce-facet-options': AtomicCommerceFacetOptions;
  }
}
