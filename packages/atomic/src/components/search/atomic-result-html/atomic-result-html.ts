import {Schema, StringValue} from '@coveo/bueno';
import type {Result} from '@coveo/headless';
import {html, LitElement, nothing} from 'lit';
import {customElement, property, state} from 'lit/decorators.js';
import {when} from 'lit/directives/when.js';
import {ValidatePropsController} from '@/src/components/common/validate-props-controller/validate-props-controller';
import type {Bindings} from '@/src/components/search/atomic-search-interface/atomic-search-interface';
import {createResultContextController} from '@/src/components/search/result-template-component-utils/context/result-context-controller';
import {bindingGuard} from '@/src/decorators/binding-guard';
import {bindings} from '@/src/decorators/bindings';
import {errorGuard} from '@/src/decorators/error-guard';
import type {InitializableComponent} from '@/src/decorators/types';
import {getStringValueFromResultOrNull} from '@/src/utils/result-utils';
import '../atomic-html/atomic-html';
import {withTailwindStyles} from '@/src/decorators/with-tailwind-styles';
import {itemFieldStyles} from '@/src/components/common/item-field/item-field-styles';

/**
 * The `atomic-result-html` component renders the HTML value of a string result field.
 *
 * There is an inherent XSS security concern associated with the usage of this component.
 *
 * Use only with fields for which you are certain the data is harmless.
 */
@customElement('atomic-result-html')
@bindings()
@withTailwindStyles
export class AtomicResultHtml extends LitElement implements InitializableComponent<Bindings> {
  static styles = itemFieldStyles;

  private static readonly propsSchema = new Schema({
    field: new StringValue({required: true, emptyAllowed: false}),
  });

  /**
   * The result field which the component should use.
   * Searches for the specified field in the property of `Result` then `Result.raw`.
   * If unset, the component will not render.
   * It's important to include the necessary field in the `ResultList` component.
   */
  @property({type: String, reflect: true}) field?: string;

  /**
   * Whether to render the HTML content without sanitizing it.
   * Only set this when the content comes from a trusted source.
   */
  @property({type: Boolean, attribute: 'disable-sanitization', reflect: true})
  public disableSanitization = false;

  @state() private result?: Result;
  @state() public bindings!: Bindings;
  @state() public error?: Error;

  private resultController = createResultContextController(this);

  constructor() {
    super();

    new ValidatePropsController(
      this,
      () => ({
        field: this.field,
      }),
      AtomicResultHtml.propsSchema
    );
  }

  public initialize() {
    if (!this.result && this.resultController.item) {
      const item = this.resultController.item;
      if ('result' in item) {
        this.result = item.result;
      } else {
        this.result = item;
      }
    }
  }

  @bindingGuard()
  @errorGuard()
  render() {
    return html`
      ${when(
        this.result && this.field,
        () => this.renderResultHtml(),
        () => nothing
      )}
    `;
  }

  private renderResultHtml() {
    const resultValue = getStringValueFromResultOrNull(this.result!, this.field!);

    if (!resultValue) {
      this.remove();
      return nothing;
    }

    return html`
      <atomic-html
        value=${resultValue}
        ?disable-sanitization=${this.disableSanitization}
      ></atomic-html>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'atomic-result-html': AtomicResultHtml;
  }
}
