import {isUndefined} from '@coveo/bueno';
import type {InteractiveResult, Result} from '@coveo/headless';
import {type CSSResultGroup, html, LitElement} from 'lit';
import {customElement, property, state} from 'lit/decorators.js';
import {createRef} from 'lit/directives/ref.js';
import {when} from 'lit/directives/when.js';
import {exportItemFieldParts} from '@/src/components/common/item-field/export-parts';
import {itemFieldStyles} from '@/src/components/common/item-field/item-field-styles';
import {itemLinkStyles} from '@/src/components/common/item-field/item-link-styles';
import {getAttributesFromLinkSlotContent} from '@/src/components/common/item-link/attributes-slot';
import {
  clickItemLink,
  isSlotOnlyWhitespace,
  renderLinkWithItemAnalytics,
} from '@/src/components/common/item-link/item-link';
import type {Bindings} from '@/src/components/search/atomic-search-interface/interfaces';
import {createInteractiveResultContextController} from '@/src/components/search/result-template-component-utils/context/interactive-result-context-controller';
import {createResultContextController} from '@/src/components/search/result-template-component-utils/context/result-context-controller';
import {bindingGuard} from '@/src/decorators/binding-guard';
import {bindings} from '@/src/decorators/bindings';
import {errorGuard} from '@/src/decorators/error-guard';
import type {InitializableComponent} from '@/src/decorators/types';
import {withTailwindStyles} from '@/src/decorators/with-tailwind-styles';
import {buildCustomEvent} from '@/src/utils/event-utils';
import {buildStringTemplateFromResult} from '@/src/utils/result-utils';
import '@/src/components/search/atomic-result-text/atomic-result-text';

/**
 * The `atomic-result-link` component automatically converts a search result title into a clickable link to the original item. When users click the link, the component logs a click analytics event.
 * @slot default - Lets you display alternative content inside the link
 * @slot attributes - Lets you pass [attributes](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/a#attributes) down to the link element, overriding other attributes, to be used exclusively with an "a" tag such as `<a slot="attributes" target="_blank" download></a>`.
 *
 * @part link - The link element.
 * @part highlight - The highlighted keywords in the default title.
 *
 * @cssprop --atomic-result-link-color - The color of the link. Defaults to `--atomic-on-background`.
 * @cssprop --atomic-result-link-hover-color - The color of the link on hover and keyboard focus. Defaults to `--atomic-primary`.
 * @cssprop --atomic-result-link-visited-color - The color of a visited link. Defaults to `--atomic-visited`.
 */
@customElement('atomic-result-link')
@bindings()
@withTailwindStyles
export class AtomicResultLink extends LitElement implements InitializableComponent<Bindings> {
  static styles: CSSResultGroup = [itemFieldStyles, itemLinkStyles('atomic-result-link')];

  /**
   * A template literal from which to generate the `href` attribute value (see
   * [Template literals](https://developer.mozilla.org/en/docs/Web/JavaScript/Reference/Template_literals)).
   *
   * The template literal can reference any number of result properties from the parent result. It can also reference the window object.
   *
   * For example, the following markup generates an `href` value such as `http://uri.com?id=itemTitle`, using the result's `clickUri` and `itemtitle` fields.
   * ```html
   * <atomic-result-link href-template='${clickUri}?id=${raw.itemtitle}'></atomic-result-link>
   * ```
   */
  @property({reflect: true, attribute: 'href-template'})
  public hrefTemplate?: string;

  @state() private linkAttributes?: Attr[];
  @state() private stopPropagation?: boolean;
  @state() private result!: Result;
  @state() private interactiveResult!: InteractiveResult;
  private removeLinkEventHandlers?: () => void;
  private anchorRef = createRef<HTMLAnchorElement>();
  @state() private isDefaultSlotWhitespace = false;

  private onDefaultSlotChange = (event: Event) => {
    this.isDefaultSlotWhitespace = isSlotOnlyWhitespace(event);
  };

  private resultContext = createResultContextController(this);
  private interactiveResultContext = createInteractiveResultContextController(this);

  @state() public bindings!: Bindings;
  @state() public error?: Error;

  public initialize() {
    if (!this.result && this.resultContext.item) {
      const item = this.resultContext.item;
      if ('result' in item) {
        this.result = item.result;
      } else {
        this.result = item;
      }
    }

    if (!this.interactiveResult && this.interactiveResultContext.interactiveItem) {
      this.interactiveResult = this.interactiveResultContext.interactiveItem;
    }

    this.dispatchEvent(
      buildCustomEvent('atomic/resolveStopPropagation', (stopPropagation: boolean) => {
        this.stopPropagation = stopPropagation;
      })
    );
  }

  /**
   * Clicks the rendered link, the same way a user would. This logs the result click and opens the link's `href`.
   *
   * Use this method rather than querying the `a` element rendered by the component, whose markup may change.
   *
   * Does nothing if the link isn't rendered yet.
   *
   * @param options - The click options.
   * @param options.newTab - Whether to open the link in a new tab, as with a Ctrl or Cmd click. The link's `target` is set to `_blank` for this click only. Call it from a user event handler: browsers block a new tab opened outside one, but the click is still logged.
   */
  public clickLink(options?: {newTab?: boolean}): void {
    clickItemLink(this.anchorRef.value, options);
  }

  connectedCallback() {
    super.connectedCallback();
    exportItemFieldParts(this, ['link', 'highlight']);
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    if (this.removeLinkEventHandlers) {
      this.removeLinkEventHandlers();
      this.removeLinkEventHandlers = undefined;
    }
  }

  willUpdate(changedProperties: Map<string, unknown>) {
    super.willUpdate(changedProperties);
    this.linkAttributes = getAttributesFromLinkSlotContent(this, 'attributes');
  }

  @bindingGuard()
  @errorGuard()
  render() {
    return html`${when(this.result && this.interactiveResult, () => {
      const result = this.result!;
      const interactiveResult = this.interactiveResult!;

      const href = isUndefined(this.hrefTemplate)
        ? result.clickUri
        : buildStringTemplateFromResult(this.hrefTemplate, result, this.bindings);

      const fallback = html`<atomic-result-text
        field="title"
        default="no-title"
      ></atomic-result-text>`;

      return renderLinkWithItemAnalytics({
        props: {
          href,
          part: 'link',
          ref: this.anchorRef,
          onSelect: () => interactiveResult.select(),
          onBeginDelayedSelect: () => interactiveResult.beginDelayedSelect(),
          onCancelPendingSelect: () => interactiveResult.cancelPendingSelect(),
          attributes: this.linkAttributes,
          stopPropagation: this.stopPropagation,
          onInitializeLink: (cleanupCallback) => {
            if (this.removeLinkEventHandlers) {
              this.removeLinkEventHandlers();
            }
            this.removeLinkEventHandlers = cleanupCallback;
          },
        },
      })(html`
        <slot @slotchange=${this.onDefaultSlotChange}>${fallback}</slot
        >${when(this.isDefaultSlotWhitespace, () => fallback)}
      `);
    })}`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'atomic-result-link': AtomicResultLink;
  }
}
