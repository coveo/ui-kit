import {html, type ReactiveController, type ReactiveControllerHost, type TemplateResult} from 'lit';

type DefaultSlotHost = ReactiveControllerHost & HTMLElement;

function isDefaultSlotNode(node: ChildNode) {
  if (node instanceof Element) {
    return !node.getAttribute('slot');
  }
  if (node instanceof Text) {
    return !!node.textContent?.trim();
  }
  return false;
}

/**
 * Renders a shadow root's default slot, or its fallback when the host has no content for it.
 *
 * Unlike the native `<slot>` fallback, the fallback also shows when the host holds only
 * whitespace or comments, as it did when the component rendered in light DOM.
 */
export class DefaultSlotController implements ReactiveController {
  private observer?: MutationObserver;
  private hadContent = false;

  constructor(private host: DefaultSlotHost) {
    host.addController(this);
  }

  hostConnected() {
    this.hadContent = this.hasContent;
    this.observer = new MutationObserver(() => {
      const hasContent = this.hasContent;
      if (hasContent !== this.hadContent) {
        this.hadContent = hasContent;
        this.host.requestUpdate();
      }
    });
    this.observer.observe(this.host, {
      childList: true,
      characterData: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['slot'],
    });
  }

  hostDisconnected() {
    this.observer?.disconnect();
    this.observer = undefined;
  }

  /**
   * Whether the host has an element without a `slot` attribute, or non-whitespace text, for its
   * default slot.
   */
  public get hasContent() {
    return Array.from(this.host.childNodes).some(isDefaultSlotNode);
  }

  /**
   * Returns a default `<slot>` when the host has content for it, and the fallback otherwise.
   */
  public renderDefaultSlot(fallback?: unknown): TemplateResult | unknown {
    return this.hasContent ? html`<slot></slot>` : (fallback ?? html``);
  }
}
