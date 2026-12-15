import DOMPurify from 'dompurify';
import {
  nothing,
  type ReactiveController,
  type ReactiveControllerHost,
  type RenderOptions,
} from 'lit';
import {Directive, directive} from 'lit/directive.js';
import {isIconURL} from './asset-path-utils';

interface IconSlotLogger {
  error(message: string): void;
}

export interface IconValueOptions {
  /**
   * The attribute of the icon property.
   */
  attribute: string;
  /**
   * What to pass instead of a value that is not a URL, as a phrase, for example "a `<svg slot=\"icon\">` child element".
   */
  replacement: string;
}

const loggedInvalidIconsByLogger = new WeakMap<IconSlotLogger, Set<string>>();

/**
 * Whether an icon property value can be used: an `assets://` value, a URL that starts with `http://`, `https://`,
 * `./`, `../` or a single `/`, or a `data:image/svg+xml` URL. An unset or empty value is valid, and means that no
 * icon is set.
 *
 * When the value is not valid, logs an error once per engine for that property of that component.
 */
export function validateIconValue(
  logger: IconSlotLogger | undefined,
  host: Element,
  value: unknown,
  {attribute, replacement}: IconValueOptions
): value is string | undefined | null {
  if (value === undefined || value === null || value === '') {
    return true;
  }
  if (typeof value === 'string' && isIconURL(value)) {
    return true;
  }
  if (logger) {
    const api = `${host.tagName.toLowerCase()}[${attribute}]`;
    let loggedApis = loggedInvalidIconsByLogger.get(logger);
    if (!loggedApis) {
      loggedApis = new Set();
      loggedInvalidIconsByLogger.set(logger, loggedApis);
    }
    if (!loggedApis.has(api)) {
      loggedApis.add(api);
      logger.error(
        `The \`${attribute}\` property of \`${host.tagName.toLowerCase()}\` accepts only a URL that starts with \`http://\`, \`https://\`, \`./\`, \`../\` or a single \`/\`, a \`data:image/svg+xml\` URL, or an \`assets://\` value. Its value was ignored. To display an inline SVG, pass it as ${replacement} instead.`
      );
    }
  }
  return false;
}

export interface IconSlotControllerOptions {
  /**
   * The attribute of the icon property.
   */
  attribute: string;
  /**
   * The slot whose `<svg>` child replaces the icon property.
   */
  slot: string;
  /**
   * The icon drawn when the icon property is not set or holds a value that is not a URL. It is never written to the
   * icon property.
   */
  builtInIcon?: string;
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
  const svg = fragment?.firstElementChild;
  if (!(svg instanceof SVGSVGElement)) {
    return null;
  }
  svg.removeAttribute('slot');
  return svg;
};

/**
 * Tracks the `<svg slot="...">` child of a component with an icon property, and resolves the icon to draw from the
 * property: its value when it is a URL or an `assets://` value, the built-in icon otherwise. Logs an error when the
 * property holds any other value, such as a stringified SVG.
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
    this.validate();
  }

  /**
   * Logs an error, once per engine, if the icon property holds a value that is not a URL or an `assets://` value.
   *
   * @returns Whether the value of the icon property can be used.
   */
  public validate() {
    return validateIconValue(this.options.getLogger(), this.host, this.options.getValue(), {
      attribute: this.options.attribute,
      replacement: `a \`<svg slot="${this.options.slot}">\` child element`,
    });
  }

  /**
   * The icon to pass to `atomic-icon`: the value of the icon property when it is set to a URL or an `assets://` value,
   * the built-in icon otherwise.
   */
  public get icon(): string | undefined {
    const value = this.options.getValue();
    if (typeof value === 'string' && value !== '' && isIconURL(value)) {
      return value;
    }
    return this.options.builtInIcon;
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
