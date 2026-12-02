import {loadRecommendationActions} from '@coveo/headless/recommendation';
import {css, html, LitElement} from 'lit';
import {customElement, property, state} from 'lit/decorators.js';
import {when} from 'lit/directives/when.js';
import {renderButton} from '@/src/components/common/button';
import type {Bindings} from '@/src/components/search/atomic-search-interface/atomic-search-interface';
import {bindings} from '@/src/decorators/bindings';
import {errorGuard} from '@/src/decorators/error-guard';
import type {InitializableComponent} from '@/src/decorators/types';
import {withTailwindStyles} from '@/src/decorators/with-tailwind-styles';
import {isIconURL} from '@/src/utils/asset-path-utils';
import {IconSlotController} from '@/src/utils/icon-slot-utils';
import CloseIcon from '../../../images/close.svg';
import SearchIcon from '../../../images/search.svg';
import '@/src/components/common/atomic-icon/atomic-icon';

const numberOrPixelValuePattern = new RegExp(/^(?=.*(?:\d+|px)$).*$/);

/**
 * The `atomic-ipx-button` component renders a button that toggles the IPX modal.
 *
 * @part ipx-button - The main button element.
 * @part button-icon - The icon container within the button.
 * @part button-text - The text label within the button.
 * @part ipx-close-icon - The close icon.
 * @part ipx-open-icon - The open icon.
 * @part container - The container div.
 *
 * @slot close-icon - An `<svg>` element to display as the close icon. It replaces the `closeicon` value. The `<svg>` should have a `viewBox`; it is sized to the button icon.
 * @slot open-icon - An `<svg>` element to display as the open icon. It replaces the `openicon` value. The `<svg>` should have a `viewBox`; it is sized to the button icon.
 *
 * @cssprop --atomic-ipx-button-height - The height of the IPX button.
 */
@customElement('atomic-ipx-button')
@bindings()
@withTailwindStyles
export class AtomicIpxButton extends LitElement implements InitializableComponent<Bindings> {
  static styles = css`
    @reference '../../../utils/tailwind.global.tw.css';

    :host {
      [part='ipx-button'] {
        @apply fixed right-12 bottom-1 px-3 whitespace-nowrap;
        height: var(--atomic-ipx-button-height, 2.75rem);
      }

      [part='button-icon'] {
        @apply relative inline-block h-4 w-4 p-0 align-middle;
        font-size: 100%;
      }

      [part='button-text'] {
        @apply ml-2 overflow-hidden;
      }

      [part='ipx-close-icon'],
      [part='ipx-open-icon'] {
        @apply absolute left-0;
        transition: transform 500ms;
      }
    }
  `;

  /**
   * The label that will be shown to the user.
   */
  @property({type: String, reflect: true}) public label?: string;

  /**
   * The close icon of the button.
   *
   * - Use a value that starts with `http://`, `https://`, `./`, `../`, or a single `/`, to fetch and display an icon from a given location.
   * - Use a `data:image/svg+xml` URL, to display an icon encoded in the URL. It is decoded locally, not fetched.
   * - Use a value that starts with `assets://`, to display an icon from the Atomic package.
   *
   * Any other value is ignored and logs an error. To display an inline SVG, use a `<svg slot="close-icon">` child element instead.
   * When the component has a `<svg slot="close-icon">` child element, that element is displayed instead of this value.
   * When neither is set, the component displays its built-in icon.
   */
  @property({type: String, reflect: true}) public closeIcon?: string;

  /**
   * The open icon of the button.
   *
   * - Use a value that starts with `http://`, `https://`, `./`, `../`, or a single `/`, to fetch and display an icon from a given location.
   * - Use a `data:image/svg+xml` URL, to display an icon encoded in the URL. It is decoded locally, not fetched.
   * - Use a value that starts with `assets://`, to display an icon from the Atomic package.
   *
   * Any other value is ignored and logs an error. To display an inline SVG, use a `<svg slot="open-icon">` child element instead.
   * When the component has a `<svg slot="open-icon">` child element, that element is displayed instead of this value.
   * When neither is set, the component displays its built-in icon.
   */
  @property({type: String, reflect: true}) public openIcon?: string;

  /**
   * Whether the IPX modal is open.
   */
  @property({type: Boolean, reflect: true, attribute: 'is-modal-open'})
  public isModalOpen = false;

  @state() public bindings!: Bindings;
  @state() public error?: Error;

  private recommendationsLoaded = false;
  private closeIconSlot = new IconSlotController(this, {
    attribute: 'closeicon',
    slot: 'close-icon',
    builtInIcon: CloseIcon,
    getValue: () => this.closeIcon,
    getLogger: () => this.bindings?.engine?.logger,
  });
  private openIconSlot = new IconSlotController(this, {
    attribute: 'openicon',
    slot: 'open-icon',
    builtInIcon: SearchIcon,
    getValue: () => this.openIcon,
    getLogger: () => this.bindings?.engine?.logger,
  });

  public initialize() {}

  private async getRecommendations() {
    const recsEngine =
      this.bindings.interfaceElement.querySelector('atomic-recs-interface')?.engine;
    if (recsEngine) {
      this.recommendationsLoaded = true;
      recsEngine.dispatch(loadRecommendationActions(recsEngine).getRecommendations());
    }
  }

  private async onClick() {
    if (!this.recommendationsLoaded) {
      await this.getRecommendations();
    }
    this.isModalOpen ? this.close() : this.open();
  }

  private renderIPXButton() {
    const ariaLabel = this.isModalOpen ? 'Close' : 'Open';

    return renderButton({
      props: {
        style: 'primary',
        part: 'ipx-button',
        class: 'my-2',
        onClick: () => this.onClick(),
        ariaLabel: this.label ?? ariaLabel,
        ariaExpanded: this.isModalOpen ? 'true' : 'false',
      },
    })(html`
      <span part="button-icon">
        <atomic-icon part="ipx-close-icon" .internalIcon=${this.getIcon(this.closeIconSlot.icon)}
          ><slot name="close-icon"></slot
        ></atomic-icon>
        <atomic-icon part="ipx-open-icon" .internalIcon=${this.getIcon(this.openIconSlot.icon)}
          ><slot name="open-icon"></slot
        ></atomic-icon>
      </span>
      ${when(this.label, () => html`<span part="button-text">${this.label}</span>`)}
    `);
  }

  @errorGuard()
  render() {
    const [displayedIcon, hiddenIcon] = this.isModalOpen
      ? ['ipx-close-icon', 'ipx-open-icon']
      : ['ipx-open-icon', 'ipx-close-icon'];
    if (this.isModalOpen && !this.recommendationsLoaded) {
      this.getRecommendations();
    }

    return html`
      <style>
        [part='${displayedIcon}'] {
          transform: translateY(0rem);
        }
        [part='${hiddenIcon}'] {
          transform: translateY(3rem);
        }

        .btn-open {
          [part='${displayedIcon}'] {
            transform: translateY(3rem);
          }

          [part='${hiddenIcon}'] {
            transform: translateY(0rem);
          }
        }
      </style>
      <div class="flex flex-col items-center" part="container">${this.renderIPXButton()}</div>
    `;
  }

  private get ipxModal() {
    return this.bindings?.interfaceElement?.querySelector('atomic-ipx-modal');
  }

  private open() {
    this.isModalOpen = true;
    this.classList.add('btn-open');
    this.ipxModal?.toggleAttribute('is-open', true);
  }

  private close() {
    this.isModalOpen = false;
    this.classList.remove('btn-open');
    this.ipxModal?.toggleAttribute('is-open', false);
  }

  private getIcon(icon: string | undefined) {
    if (!icon || isIconURL(icon)) {
      return icon;
    }
    const initialDiv = document.createElement('div')!;
    initialDiv.innerHTML = icon;
    const iconElement = initialDiv.querySelector('svg');
    if (!iconElement) {
      return initialDiv.innerHTML;
    }
    const iconWidth = this.getIconWidth(iconElement);
    const iconHeight = this.getIconHeight(iconElement);
    this.cleanupSVGStyles(iconElement);
    if (iconWidth && iconHeight) {
      iconElement.setAttribute('viewBox', `0 0 ${iconWidth} ${iconHeight}`);
    }
    return initialDiv.innerHTML;
  }

  private cleanupSVGStyles(iconElement: SVGSVGElement) {
    iconElement.removeAttribute('style');
    iconElement.removeAttribute('width');
    iconElement.removeAttribute('height');
  }

  private getIconWidth(icon: SVGSVGElement) {
    const width = icon.getAttribute('width') ?? '';
    if (numberOrPixelValuePattern.test(width)) {
      return width;
    }
    return null;
  }

  private getIconHeight(icon: SVGSVGElement) {
    const height = icon.getAttribute('height') ?? '';
    if (numberOrPixelValuePattern.test(height)) {
      return height;
    }
    return null;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'atomic-ipx-button': AtomicIpxButton;
  }
}
