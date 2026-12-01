import DOMPurify from 'dompurify';
import {
  nothing,
  type ReactiveController,
  type ReactiveControllerHost,
  type RenderOptions,
} from 'lit';
import {Directive, directive} from 'lit/directive.js';
import {warnDeprecatedOnce} from './deprecation-utils';

interface IconSlotLogger {
  warn(message: string): void;
}

/**
 * Whether an icon value is markup, such as a stringified SVG, that `atomic-icon` displays inline. A URL, an `assets://`
 * value or a `data:` URL is not, and neither is a value such as `star`, which is not an icon in any form.
 */
export function isInlineSvgIcon(value: unknown): value is string {
  return typeof value === 'string' && value.trimStart().startsWith('<');
}

export interface InlineSvgIconWarningOptions {
  /**
   * The attribute of the icon property.
   */
  attribute: string;
  /**
   * The slot that replaces the inline SVG form of the property.
   */
  slot: string;
  /**
   * The built-in value of the property, which never logs a warning.
   */
  defaultValue?: string;
}

/**
 * Logs a deprecation warning, once per engine, when an icon property receives a stringified SVG other than its
 * built-in default.
 */
export function warnOnInlineSvgIcon(
  logger: IconSlotLogger | undefined,
  host: Element,
  value: unknown,
  {attribute, slot, defaultValue}: InlineSvgIconWarningOptions
) {
  if (!logger || value === defaultValue || !isInlineSvgIcon(value)) {
    return;
  }

  warnDeprecatedOnce(
    logger,
    `A stringified SVG in the \`${attribute}\` property of \`${host.tagName.toLowerCase()}\``,
    `Pass the SVG as a child element instead, for example \`<svg slot="${slot}">...</svg>\`, or as a \`data:image/svg+xml\` URL.`
  );
}

export interface IconSlotControllerOptions extends InlineSvgIconWarningOptions {
  /**
   * Returns the current value of the icon property.
   */
  getValue: () => unknown;
  /**
   * Returns the logger of the engine the host is bound to, if any.
   */
  getLogger: () => IconSlotLogger | undefined;
  /**
   * Called whenever the slotted `<svg>` or its sanitized copy changes, for a host that draws the icon outside of its own
   * render, such as search box suggestions.
   */
  onChange?: () => void;
}

const sanitizeSvg = (source: SVGSVGElement) => {
  const fragment = DOMPurify.sanitize(source.outerHTML, {
    USE_PROFILES: {svg: true, svgFilters: true},
    FORBID_ATTR: ['tabindex'],
    RETURN_DOM_FRAGMENT: true,
  });
  const svg = fragment.firstElementChild;
  if (!(svg instanceof SVGSVGElement)) {
    return null;
  }
  svg.removeAttribute('slot');
  return svg;
};

/**
 * Tracks the `<svg slot="...">` child of a component with an icon property, and logs a deprecation warning when the
 * property receives a stringified SVG.
 *
 * A component that draws the icon once renders a `<slot>` inside its `atomic-icon`. A component that draws it many
 * times, or that has no shadow root, uses the child as a source instead: `svg` is a sanitized copy of it, which
 * `cloneIcon` clones wherever the icon is drawn.
 */
export class IconSlotController implements ReactiveController {
  private readonly childObserver = new MutationObserver((records) => {
    if (records.some(({target}) => target === this.host || target.parentNode === this.host)) {
      this.updateSource();
    }
  });
  private readonly sourceObserver = new MutationObserver(() => this.invalidate());
  private currentSource: SVGSVGElement | null = null;
  private sanitizedSvg: SVGSVGElement | null | undefined;

  constructor(
    private readonly host: ReactiveControllerHost & HTMLElement,
    private readonly options: IconSlotControllerOptions
  ) {
    host.addController(this);
  }

  hostConnected() {
    this.childObserver.observe(this.host, {
      childList: true,
      subtree: true,
      attributeFilter: ['slot'],
    });
    this.updateSource(true);
  }

  hostDisconnected() {
    this.childObserver.disconnect();
    this.sourceObserver.disconnect();
  }

  hostUpdate() {
    this.warn();
  }

  /**
   * Logs the deprecation warning if the icon property holds a customer-set stringified SVG.
   */
  public warn() {
    warnOnInlineSvgIcon(this.options.getLogger(), this.host, this.options.getValue(), this.options);
  }

  /**
   * The `<svg>` child of the host assigned to the slot, if any.
   */
  public get source() {
    return this.currentSource;
  }

  /**
   * A sanitized copy of the slotted `<svg>`, without `tabindex` since the icon is decorative, to clone wherever the icon is
   * drawn. It stays the same object until the slotted `<svg>` changes.
   */
  public get svg() {
    if (this.sanitizedSvg === undefined) {
      this.sanitizedSvg = this.currentSource ? sanitizeSvg(this.currentSource) : null;
    }
    return this.sanitizedSvg;
  }

  private findSource() {
    for (const child of Array.from(this.host.children)) {
      if (child instanceof SVGSVGElement && child.getAttribute('slot') === this.options.slot) {
        return child;
      }
    }
    return null;
  }

  private updateSource(force = false) {
    const source = this.findSource();
    if (!force && source === this.currentSource) {
      return;
    }
    this.currentSource = source;
    this.sourceObserver.disconnect();
    if (source) {
      this.sourceObserver.observe(source, {
        attributes: true,
        characterData: true,
        childList: true,
        subtree: true,
      });
    }
    this.invalidate();
  }

  private invalidate() {
    this.sanitizedSvg = undefined;
    this.host.requestUpdate();
    this.options.onChange?.();
  }
}

class CloneIconDirective extends Directive {
  private svg?: SVGSVGElement;
  private clone?: Node;

  render(svg: SVGSVGElement | null | undefined) {
    if (!svg) {
      this.svg = undefined;
      this.clone = undefined;
      return nothing;
    }
    if (svg !== this.svg) {
      this.svg = svg;
      this.clone = svg.cloneNode(true);
    }
    return this.clone;
  }
}

/**
 * Renders a clone of a sanitized icon `<svg>`, to place inside an `atomic-icon`. The clone is kept across renders until
 * the `<svg>` changes. Renders nothing when there is no `<svg>`.
 */
export const cloneIcon = directive(CloneIconDirective);

/**
 * Makes a host without a shadow root render before its children. An icon `<svg>` appended after the first render then
 * stays out of the content Lit renders, which Lit would otherwise remove along with that content when it changes.
 * Call it from `createRenderRoot`.
 */
export const renderBeforeChildren = (host: HTMLElement, renderOptions: RenderOptions) => {
  const marker = document.createComment('');
  host.insertBefore(marker, host.firstChild);
  renderOptions.renderBefore = marker;
};
