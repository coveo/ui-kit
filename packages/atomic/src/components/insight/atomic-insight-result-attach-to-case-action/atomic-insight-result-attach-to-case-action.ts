import {type AttachedResults, buildAttachedResults, type Result} from '@coveo/headless/insight';
import {html, LitElement} from 'lit';
import {customElement, state} from 'lit/decorators.js';
import {renderIconButton} from '@/src/components/common/icon-button';
import {ItemContextController} from '@/src/components/common/item-list/context/item-context-controller';
import type {InsightBindings} from '@/src/components/insight/atomic-insight-interface/atomic-insight-interface';
import {bindStateToController} from '@/src/decorators/bind-state';
import {bindingGuard} from '@/src/decorators/binding-guard';
import {bindings} from '@/src/decorators/bindings';
import {errorGuard} from '@/src/decorators/error-guard';
import type {InitializableComponent} from '@/src/decorators/types';
import AttachIcon from '../../../images/attach.svg';
import DetachIcon from '../../../images/detach.svg';
import {withTailwindStyles} from '@/src/decorators/with-tailwind-styles';
import {exportItemFieldParts} from '@/src/components/common/item-field/export-parts';
import {itemFieldStyles} from '@/src/components/common/item-field/item-field-styles';
import {
  insightResultActionParts,
  insightResultSiblingActionStyles,
} from '@/src/components/insight/atomic-insight-result-action/result-action-styles';

export interface InsightResultAttachToCaseEvent {
  callback: () => void;
  result: Result;
}

/**
 * The `atomic-insight-result-attach-to-case-action` component can be nested
 * inside a `atomic-insight-result-actions` to render an interactive button
 * that will emit an `atomic/insight/attachToCase/attach` or
 * `atomic/insight/attachToCase/detach` JavaScript event, based on its current
 * state, when clicked.
 *
 * @part result-action-container - The result action container
 * @part result-action-button - The result action button
 * @part result-action-icon - The result action icon
 *
 * @cssprop --atomic-insight-result-action-size - The width and height of the button. Defaults to `2.6rem`, or to `2rem` when the result also holds an `atomic-insight-result-action`.
 */
@customElement('atomic-insight-result-attach-to-case-action')
@bindings()
@withTailwindStyles
export class AtomicInsightResultAttachToCaseAction
  extends LitElement
  implements InitializableComponent<InsightBindings>
{
  @state() public bindings!: InsightBindings;
  @state() public error?: Error;

  public attachedResults!: AttachedResults;

  @bindStateToController('attachedResults')
  @state()
  // oxlint-disable-next-line @typescript-eslint/ban-ts-comment -- Type error only appears without a build.
  // @ts-ignore - Binds headless state to trigger Lit re-renders.
  // oxlint-disable-next-line no-unused-private-class-members -- Binds headless state to trigger Lit re-renders.
  private attachedResultsState!: Record<string, never>;

  private itemContextController!: ItemContextController<Result>;

  static styles = [itemFieldStyles, insightResultSiblingActionStyles];

  connectedCallback() {
    super.connectedCallback();
    exportItemFieldParts(this, insightResultActionParts);
  }

  constructor() {
    super();
    this.itemContextController = new ItemContextController<Result>(this, {
      parentName: 'atomic-insight-result',
      folded: false,
    });
  }

  private get result(): Result | null {
    return this.itemContextController.item;
  }

  public initialize() {
    const caseId: string = this.bindings.engine.state.insightCaseContext?.caseId || '';
    this.attachedResults = buildAttachedResults(this.bindings.engine, {
      options: {
        caseId: caseId,
      },
    });
  }

  private onClick() {
    if (!this.result) {
      return;
    }

    if (this.attachedResults.isAttached(this.result)) {
      this.dispatchEvent(
        new CustomEvent<InsightResultAttachToCaseEvent>('atomic/insight/attachToCase/detach', {
          bubbles: true,
          composed: true,
          cancelable: true,
          detail: {
            callback: () => this.attachedResults.detach(this.result!),
            result: this.result,
          },
        })
      );
    } else {
      this.dispatchEvent(
        new CustomEvent<InsightResultAttachToCaseEvent>('atomic/insight/attachToCase/attach', {
          bubbles: true,
          composed: true,
          cancelable: true,
          detail: {
            callback: () => this.attachedResults.attach(this.result!),
            result: this.result,
          },
        })
      );
    }
  }

  private getIcon() {
    return this.result && this.attachedResults?.isAttached(this.result) ? DetachIcon : AttachIcon;
  }

  private getTooltip() {
    return this.result && this.attachedResults?.isAttached(this.result)
      ? this.bindings.i18n.t('detach-from-case')
      : this.bindings.i18n.t('attach-to-case');
  }

  @bindingGuard()
  @errorGuard()
  render() {
    if (!this.result || !this.attachedResults) {
      return html``;
    }

    return renderIconButton({
      props: {
        partPrefix: 'result-action',
        style: 'outline-neutral',
        icon: this.getIcon(),
        ariaLabel: this.getTooltip(),
        title: this.getTooltip(),
        onClick: () => this.onClick(),
      },
    });
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'atomic-insight-result-attach-to-case-action': AtomicInsightResultAttachToCaseAction;
  }
}
