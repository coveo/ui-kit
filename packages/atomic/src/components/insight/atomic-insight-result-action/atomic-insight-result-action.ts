import type {Result} from '@coveo/headless';
import {
  type InsightAnalyticsActionCreators,
  loadInsightAnalyticsActions,
} from '@coveo/headless/insight';
import {LitElement} from 'lit';
import {customElement, property, state} from 'lit/decorators.js';
import {renderIconButton} from '@/src/components/common/icon-button';
import {ItemContextController} from '@/src/components/common/item-list/context/item-context-controller';
import type {InsightBindings} from '@/src/components/insight/atomic-insight-interface/atomic-insight-interface';
import {bindingGuard} from '@/src/decorators/binding-guard';
import {bindings} from '@/src/decorators/bindings';
import {errorGuard} from '@/src/decorators/error-guard';
import type {InitializableComponent} from '@/src/decorators/types';
import {IconSlotController} from '@/src/utils/icon-slot-utils';
import {
  adoptSiblingActionSizing,
  insightResultActionParts,
  insightResultActionStyles,
} from './result-action-styles';
import AttachIcon from '../../../images/attach.svg';
import CopyIcon from '../../../images/copy-dark.svg';
import EmailIcon from '../../../images/email.svg';
import QuickviewIcon from '../../../images/preview.svg';
import FeedIcon from '../../../images/share-post.svg';
import {withTailwindStyles} from '@/src/decorators/with-tailwind-styles';
import {exportItemFieldParts} from '@/src/components/common/item-field/export-parts';
import {itemFieldStyles} from '@/src/components/common/item-field/item-field-styles';

export interface InsightResultActionClickedEvent {
  action: string;
  result: Result;
}

export enum Actions {
  CopyToClipboard = 'copyToClipboard',
  AttachToCase = 'attachToCase',
  Quickview = 'quickview',
  PostToFeed = 'postToFeed',
  SendAsEmail = 'sendAsEmail',
}

/**
 * The `atomic-insight-result-action` component renders an interactive action button for insight results.
 *
 * @part result-action-container - The result action container
 * @part result-action-button - The result action button
 * @part result-action-icon - The result action icon
 *
 * @cssprop --atomic-insight-result-action-size - The width and height of the button. Defaults to `2rem`.
 *
 * @slot icon - An `<svg>` element to display as the action icon. It replaces the `icon` value. The component copies it into the button icon, so page CSS, `::slotted` and `slotchange` don't reach the copy: style it with its own attributes, such as `fill="currentColor"`.
 * @event atomicInsightResultActionClicked - Fired when the action button is clicked. The event detail contains the action type and the result object.
 */
@customElement('atomic-insight-result-action')
@bindings()
@withTailwindStyles
export class AtomicInsightResultAction
  extends LitElement
  implements InitializableComponent<InsightBindings>
{
  static styles = [itemFieldStyles, insightResultActionStyles];

  /**
   * The result action icon to display. When empty, the icon of the `action` is displayed.
   *
   * - Use a value that starts with `http://`, `https://`, `./`, `../`, or a single `/`, to fetch and display an icon from a given location.
   * - Use a `data:image/svg+xml` URL, to display an icon encoded in the URL. It is decoded locally, not fetched.
   * - Use a value that starts with `assets://`, to display an icon from the Atomic package.
   *
   * Any other value is ignored and logs an error. To display an inline SVG, use a `<svg slot="icon">` child element instead.
   * When the component has a `<svg slot="icon">` child element, that element is displayed instead of this value.
   */
  @property({type: String}) icon = '';

  /**
   * The text tooltip to show on the result action icon.
   */
  @property({type: String}) tooltip = '';

  /**
   * The text tooltip to show on the result action icon for some time after clicking the button.
   */
  @property({type: String, attribute: 'tooltip-on-click'}) tooltipOnClick = '';

  /**
   * The type of action to perform when the result action is clicked.
   * This will be sent along the event fired when the button is clicked.
   */
  @property({type: String}) action: Actions | string = '';

  @state() public bindings!: InsightBindings;
  @state() public error?: Error;
  @state() private currentTooltip = '';

  private itemContextController!: ItemContextController<Result>;
  private iconSlot = new IconSlotController(this, {
    attribute: 'icon',
    slot: 'icon',
    getValue: () => this.icon,
    getLogger: () => this.bindings?.engine?.logger,
  });
  private actions!: InsightAnalyticsActionCreators;
  private tooltipResetTimeout?: ReturnType<typeof setTimeout>;

  constructor() {
    super();
    this.itemContextController = new ItemContextController<Result>(this, {
      parentName: 'atomic-insight-result',
      folded: false,
    });
  }

  connectedCallback() {
    super.connectedCallback();
    exportItemFieldParts(this, insightResultActionParts);
    adoptSiblingActionSizing(this);
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    clearTimeout(this.tooltipResetTimeout);
  }

  private get result(): Result | null {
    return this.itemContextController.item;
  }

  public initialize() {
    this.actions = loadInsightAnalyticsActions(this.bindings.engine);
    this.currentTooltip = this.tooltip;
  }

  private onClick() {
    if (!this.result) {
      return;
    }

    if (this.tooltipOnClick) {
      const originalTooltip = this.tooltip;
      this.currentTooltip = this.tooltipOnClick;
      clearTimeout(this.tooltipResetTimeout);
      this.tooltipResetTimeout = setTimeout(() => {
        this.currentTooltip = originalTooltip;
      }, 1000);
    }

    switch (this.action) {
      case Actions.CopyToClipboard:
        this.bindings.engine.dispatch(this.actions.logCopyToClipboard(this.result));
        navigator.clipboard.writeText(this.result.clickUri);
        break;
      case Actions.PostToFeed:
        this.bindings.engine.dispatch(this.actions.logFeedItemTextPost(this.result));
        break;
      case Actions.SendAsEmail:
        this.bindings.engine.dispatch(this.actions.logCaseSendEmail(this.result));
        break;
    }

    this.dispatchEvent(
      new CustomEvent<InsightResultActionClickedEvent>('atomicInsightResultActionClicked', {
        bubbles: true,
        composed: true,
        cancelable: true,
        detail: {action: this.action, result: this.result},
      })
    );
  }

  private getIcon() {
    const icon = this.iconSlot.icon;
    if (icon) {
      return icon;
    }

    switch (this.action) {
      case Actions.CopyToClipboard:
        return CopyIcon;
      case Actions.AttachToCase:
        return AttachIcon;
      case Actions.Quickview:
        return QuickviewIcon;
      case Actions.PostToFeed:
        return FeedIcon;
      case Actions.SendAsEmail:
        return EmailIcon;
      default:
        return QuickviewIcon;
    }
  }

  @bindingGuard()
  @errorGuard()
  render() {
    if (!this.result) {
      return null;
    }

    return renderIconButton({
      props: {
        partPrefix: 'result-action',
        style: 'outline-neutral',
        icon: this.getIcon(),
        iconSvg: this.iconSlot.svg,
        title: this.currentTooltip,
        onClick: () => this.onClick(),
      },
    });
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'atomic-insight-result-action': AtomicInsightResultAction;
  }
}
