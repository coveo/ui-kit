import {type Product, ProductTemplatesHelpers} from '@coveo/headless/commerce';
import {html, LitElement} from 'lit';
import {customElement, property, state} from 'lit/decorators.js';
import {when} from 'lit/directives/when.js';
import {createProductContextController} from '@/src/components/commerce/product-template-component-utils/context/product-context-controller.js';
import ratingStyles from '@/src/components/common/atomic-rating/atomic-rating.tw.css.js';
import {computeNumberOfStars} from '@/src/components/common/atomic-rating/rating-utils.js';
import {bindingGuard} from '@/src/decorators/binding-guard';
import {bindings} from '@/src/decorators/bindings.js';
import {errorGuard} from '@/src/decorators/error-guard';
import type {InitializableComponent} from '@/src/decorators/types.js';
import {IconSlotController} from '@/src/utils/icon-slot-utils';
import Star from '../../../images/star.svg';
import {renderRating} from '../../common/atomic-rating/rating';
import type {CommerceBindings} from '../atomic-commerce-interface/atomic-commerce-interface.js';
import {withTailwindStyles} from '@/src/decorators/with-tailwind-styles';
import {exportItemFieldParts} from '@/src/components/common/item-field/export-parts';
import {itemFieldStyles} from '@/src/components/common/item-field/item-field-styles';

/**
 * The `atomic-product-rating` element renders a star rating.
 *
 * @part value-rating - The wrapper that contains the row of inactive stars and the row of active stars.
 * @part value-rating-icon - The individual star icons used in the rating display.
 * @part rating-details - The value of the `rating-details-field`, next to the rating.
 *
 * @cssprop --atomic-rating-icon-active-color - Color of the icon when active.
 * @cssprop --atomic-rating-icon-inactive-color - Color of the icon when inactive.
 * @cssprop --atomic-rating-icon-outline - Outline color of the icon.
 *
 * @slot icon - An `<svg>` element to display as the rating icon. It replaces the `icon` value. The component copies it into each rating icon, so page CSS, `::slotted` and `slotchange` don't reach the copies: style it with its own attributes and the `--atomic-rating-icon-*` variables.
 */
@customElement('atomic-product-rating')
@bindings()
@withTailwindStyles
export class AtomicProductRating
  extends LitElement
  implements InitializableComponent<CommerceBindings>
{
  @state() public bindings!: CommerceBindings;
  @state() public error?: Error;

  private productController = createProductContextController(this);

  @state() private product!: Product;

  static styles = [itemFieldStyles, ratingStyles];

  /**
   * The numerical field whose values you want to display as a rating.
   */
  @property({reflect: true}) public field: string = 'ec_rating';

  /**
   * The field whose value you want to display next to the rating. This field can be used to display the number of reviews or the numerical value of the rating, for example.
   */
  @property({reflect: true, attribute: 'rating-details-field'})
  public ratingDetailsField?: string;

  /**
   * The maximum value of the field. This value is also used as the number of icons to be displayed.
   */
  @property({type: Number, reflect: true, attribute: 'max-value-in-index'})
  public maxValueInIndex = 5;

  /**
   * The SVG icon to use to display the rating.
   *
   * - Use a value that starts with `http://`, `https://`, `./`, `../`, or a single `/`, to fetch and display an icon from a given location.
   * - Use a `data:image/svg+xml` URL, to display an icon encoded in the URL. It is decoded locally, not fetched.
   * - Use a value that starts with `assets://`, to display an icon from the Atomic package.
   *
   * Any other value is ignored and logs an error. To display an inline SVG, use a `<svg slot="icon">` child element instead.
   * When the component has a `<svg slot="icon">` child element, that element is displayed instead of this value.
   * When neither is set, the component displays its built-in star icon.
   *
   * When using a custom icon, at least part of your icon should have the color set to `fill="currentColor"`.
   * This part of the SVG will take on the colors set in the following [variables](https://developer.mozilla.org/en-US/docs/Web/CSS/Using_CSS_custom_properties):
   *
   * - `--atomic-rating-icon-active-color`
   * - `--atomic-rating-icon-inactive-color`
   */
  @property({reflect: true, type: String}) public icon?: string;

  private iconSlot = new IconSlotController(this, {
    attribute: 'icon',
    slot: 'icon',
    builtInIcon: Star,
    getValue: () => this.icon,
    getLogger: () => this.bindings?.engine?.logger,
  });

  @state() private numberOfStars: number | null = null;
  @state() private ratingDetails: string | number | null = null;

  connectedCallback() {
    super.connectedCallback();
    exportItemFieldParts(this, ['value-rating', 'value-rating-icon', 'rating-details']);
  }

  public initialize() {
    if (!this.product && this.productController.item) {
      this.product = this.productController.item;
    }
  }

  private updateNumberOfStars() {
    const value = ProductTemplatesHelpers.getProductProperty(this.product, this.field);
    try {
      this.numberOfStars = computeNumberOfStars(value, this.field);
    } catch (error) {
      this.error = error instanceof Error ? error : new Error(`${error}`);
      this.numberOfStars = null;
    }
  }

  private updateRatingDetailsValue() {
    if (this.ratingDetailsField === undefined) {
      this.ratingDetails = null;
      return;
    }
    const value = ProductTemplatesHelpers.getProductProperty(
      this.product,
      this.ratingDetailsField
    ) as string;

    if (value === null) {
      this.ratingDetails = null;
      return;
    }

    this.ratingDetails = value;
  }

  private updateStates() {
    if (!this.product) {
      return;
    }
    this.updateNumberOfStars();
    this.updateRatingDetailsValue();
  }

  @bindingGuard()
  @errorGuard()
  render() {
    if (!this.product && this.productController.item) {
      this.product = this.productController.item;
    }

    this.updateStates();

    return html`
      ${when(
        this.numberOfStars !== null,
        () => html`
          <div class="flex items-center align-middle">
            ${renderRating({
              props: {
                i18n: this.bindings.i18n,
                icon: this.iconSlot.icon,
                iconSvg: this.iconSlot.svg,
                numberOfTotalIcons: this.maxValueInIndex,
                numberOfActiveIcons: this.numberOfStars!,
                iconSize: 0.875,
              },
            })}
            ${when(
              this.ratingDetails !== null,
              () => html`
                <span part="rating-details" class="text-neutral-dark rating-details pl-1">
                  (${this.ratingDetails})
                </span>
              `
            )}
          </div>
        `
      )}
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'atomic-product-rating': AtomicProductRating;
  }
}
