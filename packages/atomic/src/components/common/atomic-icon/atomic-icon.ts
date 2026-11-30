import DOMPurify from 'dompurify';
import {css, LitElement, nothing} from 'lit';
import {customElement, property, state} from 'lit/decorators.js';
import {guard} from 'lit/directives/guard.js';
import {unsafeSVG} from 'lit/directives/unsafe-svg.js';
import {bindingGuard} from '@/src/decorators/binding-guard';
import {bindings} from '@/src/decorators/bindings';
import {errorGuard} from '@/src/decorators/error-guard';
import type {InitializableComponent} from '@/src/decorators/types';
import {watch} from '@/src/decorators/watch';
import {LightDomMixin} from '@/src/mixins/light-dom';
import {parseAssetURL} from '@/src/utils/asset-path-utils';
import type {AnyBindings} from '../interface/bindings';
import {fetchIcon} from './fetch-icon';

/**
 * The `atomic-icon` component displays an SVG icon with a 1:1 aspect ratio.
 *
 * This component can display an icon from those available in the Atomic package, from a specific location, or as an inline SVG element.
 *
 * @slot default - An `<svg>` element to display. It replaces the `icon` value.
 */
@customElement('atomic-icon')
@bindings()
export class AtomicIcon
  extends LightDomMixin(LitElement)
  implements InitializableComponent<AnyBindings>
{
  static styles = css`
    @layer components {
      atomic-icon {
        display: inline-block;
        fill: currentColor;
        aspect-ratio: 1 / 1;
        height: auto;

        @supports not (aspect-ratio: 1 / 1) {
          height: auto;
        }

        > svg,
        > slot::slotted(svg) {
          width: 100%;
          max-height: 100%;
          aspect-ratio: 1 / 1;
          height: auto;
        }
      }
    }
  `;
  /**
   * The SVG icon to display.
   *
   * When the component has a child `<svg>` element, that element is displayed instead of this value.
   *
   * - Use a value that starts with `http://`, `https://`, `./`, `../`, or `/`, to fetch and display an icon from a given location.
   * - Use a `data:` URL, to display an icon encoded in the URL.
   * - Use a value that starts with `assets://`, to display an icon from the Atomic package.
   * - Use a stringified SVG to display it directly.
   */
  @property({type: String, reflect: true}) icon!: string;

  /**
   * The SVG icon to display when `icon` is not set, in the same formats as `icon`.
   * Atomic templates use it for their own icons so that the value is not reflected to an attribute.
   * A child `<svg>` element is displayed instead of this value, as it is for `icon`.
   *
   * @internal
   */
  @property({attribute: false}) internalIcon?: string;

  @state() bindings!: AnyBindings;
  @state() error!: Error;
  @state()
  private svg: string | null = null;
  @state()
  private hasCustomContent = false;

  private renderEnd = document.createComment('atomic-icon-custom-content');
  private readonly customContentObserver = new MutationObserver(() =>
    this.onCustomContentMutation()
  );

  constructor() {
    super();
    this.addEventListener('slotchange', () => this.updateCustomContent());
  }

  protected createRenderRoot() {
    const root = super.createRenderRoot();
    this.insertBefore(this.renderEnd, this.firstChild);
    this.renderOptions.renderBefore = this.renderEnd;
    return root;
  }

  connectedCallback() {
    super.connectedCallback();
    this.customContentObserver.observe(this, {childList: true});
    this.onCustomContentMutation();
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.customContentObserver.disconnect();
  }

  private onCustomContentMutation() {
    this.restoreRenderEnd();
    this.updateCustomContent();
  }

  private restoreRenderEnd() {
    if (this.renderEnd.parentNode === this) {
      return;
    }
    this.renderEnd = document.createComment('atomic-icon-custom-content');
    this.insertBefore(this.renderEnd, this.firstChild);
    this.renderOptions.renderBefore = this.renderEnd;
    this.requestUpdate();
  }

  private updateCustomContent() {
    let hasCustomContent = false;
    for (
      let node = this.renderEnd.nextSibling;
      node && !hasCustomContent;
      node = node.nextSibling
    ) {
      hasCustomContent =
        node instanceof SVGSVGElement ||
        (node instanceof HTMLSlotElement && node.assignedElements({flatten: true}).length > 0);
    }
    this.hasCustomContent = hasCustomContent;
  }

  private async fetchIcon(url: string) {
    try {
      return await fetchIcon(url);
    } catch (e) {
      this.error = e as Error;
      this.requestUpdate();
      return null;
    }
  }

  private validateSVG(svg: string) {
    if (!/^<svg[\s\S]+<\/svg>$/gm.test(svg)) {
      this.bindings.engine.logger.warn(
        'The inline "icon" prop is not an svg element. You may encounter rendering issues.'
      );
    }
  }

  private async getIcon() {
    const icon = this.icon ?? this.internalIcon;
    if (!this.bindings || !icon) {
      return null;
    }
    const url = parseAssetURL(icon, this.bindings.store.state.iconAssetsPath);
    const svg = url ? await this.fetchIcon(url) : icon;

    if (svg) {
      this.validateSVG(svg);
    }
    const sanitizedSvg = svg
      ? DOMPurify.sanitize(svg, {
          USE_PROFILES: {svg: true, svgFilters: true},
        })
      : null;
    return sanitizedSvg;
  }

  @watch('icon')
  @watch('internalIcon')
  public async updateIcon() {
    const svgPromise = this.getIcon();
    this.svg = await svgPromise;
  }

  public async initialize() {
    await this.updateIcon();
  }

  @bindingGuard()
  @errorGuard()
  render() {
    this.ariaHidden = 'true';
    if (this.hasCustomContent) {
      return nothing;
    }
    return guard([this.svg], () => unsafeSVG(this.svg));
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'atomic-icon': AtomicIcon;
  }
}
