import DOMPurify from 'dompurify';
import {css, LitElement, svg} from 'lit';
import {customElement, property, state} from 'lit/decorators.js';
import {guard} from 'lit/directives/guard.js';
import {unsafeSVG} from 'lit/directives/unsafe-svg.js';
import {bindingGuard} from '@/src/decorators/binding-guard';
import {errorGuard} from '@/src/decorators/error-guard';
import type {InitializableComponent} from '@/src/decorators/types';
import {watch} from '@/src/decorators/watch';
import {InitializeBindingsMixin} from '@/src/mixins/bindings-mixin';
import {LightDomMixin} from '@/src/mixins/light-dom';
import {parseAssetURL} from '@/src/utils/asset-path-utils';
import type {AnyBindings} from '../interface/bindings';
import {fetchIcon} from './fetch-icon';

/**
 * The `atomic-icon` component displays an SVG icon with a 1:1 aspect ratio.
 *
 * This component can display an icon from those available in the Atomic package, from a specific location, or as an inline SVG element.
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

        > svg {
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
   * - Use a value that starts with `http://`, `https://`, `./`, or `../`, to fetch and display an icon from a given location.
   * - Use a value that starts with `assets://`, to display an icon from the Atomic package.
   * - Use a stringified SVG to display it directly.
   */
  @property({type: String, reflect: true}) icon!: string;

  /**
   * The SVG icon to display when `icon` is not set, in the same formats as `icon`.
   * Atomic templates use it for their own icons so that the value is not reflected to an attribute.
   *
   * @internal
   */
  @property({attribute: false}) internalIcon?: string;

  @state() bindings!: AnyBindings;
  @state() public error?: Error;
  @state()
  private svg: string | null = null;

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
    return svg`${guard([this.svg], () => unsafeSVG(this.svg))}`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'atomic-icon': AtomicIcon;
  }
}
