import type {ProductTemplateCondition} from '@coveo/headless/commerce';
import {ProductTemplatesHelpers} from '@coveo/headless/commerce';
import {html, LitElement, nothing} from 'lit';
import {customElement, property, state} from 'lit/decorators.js';
import {createProductContextController} from '@/src/components/commerce/product-template-component-utils/context/product-context-controller';
import {makeFieldConditions} from '@/src/components/common/template-controller/template-utils';
import {bindings} from '@/src/decorators/bindings';
import {errorGuard} from '@/src/decorators/error-guard';
import type {InitializableComponent} from '@/src/decorators/types';
import {LightDomMixin} from '@/src/mixins/light-dom';
import {HiddenStateController} from '@/src/utils/hidden-state-controller';
import {mapProperty} from '@/src/utils/props-utils';
import type {CommerceBindings} from '../atomic-commerce-interface/atomic-commerce-interface';

/**
 * The `atomic-product-field-condition` component renders its children only when all of the conditions specified through its props are satisfied.
 * The condition properties can be based on any top-level product property of the `product` object, not restricted to fields (for example, `ec_name`).
 *
 * @slot default - The content to render if the conditions are met.
 * @cssState empty - Hides the element when its conditions are not met.
 */
@customElement('atomic-product-field-condition')
@bindings()
export class AtomicProductFieldCondition
  extends LightDomMixin(LitElement)
  implements InitializableComponent<CommerceBindings>
{
  @state() bindings!: CommerceBindings;
  @state() public error?: Error;

  private productController = createProductContextController(this);
  #hiddenState = new HiddenStateController(this);

  /**
   * A condition that is satisfied when the specified field is defined on a product (for example, `if-defined="cat_gender"` is satisfied when a product has the `cat_gender` field).
   */
  @property({type: String, attribute: 'if-defined'}) ifDefined?: string;

  /**
   * A condition that is satisfied when the specified field is not defined on a product (for example, `if-not-defined="cat_gender"` is satisfied when a product does not have the `cat_gender` field).
   */
  @property({type: String, attribute: 'if-not-defined'}) ifNotDefined?: string;

  /**
   * A condition that is satisfied when the specified field matches one of the specified values on a product (for example, `must-match-ec_color="Pink,Purple"` is satisfied when a product is either pink or purple).
   * @type {Record<string, string[]>}
   */
  @mapProperty({splitValues: true, attributePrefix: 'must-match'})
  mustMatch!: Record<string, string[]>;

  /**
   * A condition that is satisfied when the specified field does not match any of the specified values on a product (for example, `must-not-match-ec_color="Green,Black"` is satisfied when a product is neither green nor black).
   * @type {Record<string, string[]>}
   */
  @mapProperty({splitValues: true, attributePrefix: 'must-not-match'})
  mustNotMatch!: Record<string, string[]>;

  initialize() {}

  private get conditions(): ProductTemplateCondition[] {
    return makeFieldConditions(this, ProductTemplatesHelpers);
  }

  @errorGuard()
  render() {
    const product = this.productController.item;

    if (!product) {
      this.#hiddenState.isEmpty = true;
      return nothing;
    }

    const conditionsMet = this.conditions.every((condition) => condition(product));
    this.#hiddenState.isEmpty = !conditionsMet;

    return conditionsMet ? html`<slot></slot>` : nothing;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'atomic-product-field-condition': AtomicProductFieldCondition;
  }
}
