import DOMPurify from 'dompurify';
import {css, LitElement, nothing, type PropertyValues} from 'lit';
import {customElement, property, state} from 'lit/decorators.js';
import {guard} from 'lit/directives/guard.js';
import {unsafeSVG} from 'lit/directives/unsafe-svg.js';
import {bindingGuard} from '@/src/decorators/binding-guard';
import {errorGuard} from '@/src/decorators/error-guard';
import type {InitializableComponent} from '@/src/decorators/types';
import {watch} from '@/src/decorators/watch';
import {InitializeBindingsMixin} from '@/src/mixins/bindings-mixin';
import {LightDomMixin} from '@/src/mixins/light-dom';
import {decodeSvgDataURL, parseAssetURL} from '@/src/utils/asset-path-utils';
import {validateIconValue} from '@/src/utils/icon-slot-utils';
import type {AnyBindings} from '../interface/bindings';
import {fetchIcon} from './fetch-icon';

const RENDER_END_MARKER = 'atomic-icon-custom-content';

/**
 * The `atomic-icon` component displays an SVG icon with a 1:1 aspect ratio.
 *
 * This component can display an icon from those available in the Atomic package, from a specific location, or from a child `<svg>` element.
 *
 * @slot default - A direct child `<svg>` element to display. It replaces the `icon` value.
 */
@customElement('atomic-icon')
export class AtomicIcon
  extends LightDomMixin(InitializeBindingsMixin(LitElement))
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
   * - Use a value that starts with `http://`, `https://`, `./`, `../`, or a single `/`, to fetch and display an icon from a given location.
   * - Use a `data:image/svg+xml` URL, to display an icon encoded in the URL. It is decoded locally, not fetched.
   * - Use a value that starts with `assets://`, to display an icon from the Atomic package.
   *
   * Any other value is ignored and logs an error. To display an inline SVG, pass it as a child `<svg>` element instead.
   * When the component has a child `<svg>` element, that element is displayed instead of this value.
   */
  @property({type: String, reflect: true}) icon!: string;

  /**
   * The SVG icon to display when `icon` is not set, in the same formats as `icon` or as SVG markup.
   * Atomic templates use it for their own icons so that the value is not reflected to an attribute.
   * A child `<svg>` element is displayed instead of this value, as it is for `icon`.
   *
   * @internal
   */
  @property({attribute: false}) internalIcon?: string;

  @state() bindings!: AnyBindings;
  @state() public error?: Error;
  @state()
  private svg: string | null = null;
  @state()
  private hasCustomContent = false;

  private renderEnd = document.createComment(RENDER_END_MARKER);
  private readonly customContentObserver = new MutationObserver(() =>
    this.onCustomContentMutation()
  );

  constructor() {
    super();
    this.addEventListener('slotchange', () => this.updateCustomContent());
  }

  protected createRenderRoot() {
    const root = super.createRenderRoot();
    this.attachRenderEnd();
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

  /**
   * Repairs the marker before rendering when the content was replaced before the observer ran,
   * so Lit never renders before a detached marker.
   */
  protected willUpdate(changedProperties: PropertyValues) {
    super.willUpdate(changedProperties);
    if (this.renderEnd.parentNode !== this) {
      this.attachRenderEnd();
      this.updateCustomContent();
    }
  }

  private onCustomContentMutation() {
    this.restoreRenderEnd();
    this.updateCustomContent();
  }

  private restoreRenderEnd() {
    if (this.renderEnd.parentNode === this) {
      return;
    }
    this.attachRenderEnd();
    this.requestUpdate();
  }

  /**
   * Reuses a marker that is already in the content (from `cloneNode`, prerendered markup or
   * reparsed `innerHTML`) and removes the stale render output before it, so that output is
   * not mistaken for custom content.
   */
  private attachRenderEnd() {
    const existingMarker = Array.from(this.childNodes).find(
      (node): node is Comment =>
        node.nodeType === Node.COMMENT_NODE && node.nodeValue === RENDER_END_MARKER
    );
    if (existingMarker) {
      while (existingMarker.previousSibling) {
        existingMarker.previousSibling.remove();
      }
      this.renderEnd = existingMarker;
    } else {
      this.renderEnd = document.createComment(RENDER_END_MARKER);
      this.insertBefore(this.renderEnd, this.firstChild);
    }
    this.renderOptions.renderBefore = this.renderEnd;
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

  private async resolveSvg(icon: string) {
    const url = parseAssetURL(icon, this.bindings.store.state.iconAssetsPath);
    if (url) {
      return this.fetchIcon(url);
    }
    if (/^data:/i.test(icon)) {
      return decodeSvgDataURL(icon);
    }
    return icon;
  }

  private async getIcon() {
    const icon = this.icon ?? this.internalIcon;
    if (!this.bindings || !icon) {
      return null;
    }
    if (
      this.icon &&
      !validateIconValue(this.bindings.engine?.logger, this, this.icon, {
        attribute: 'icon',
        replacement: 'a child `<svg>` element',
      })
    ) {
      return null;
    }
    const svg = await this.resolveSvg(icon);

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
