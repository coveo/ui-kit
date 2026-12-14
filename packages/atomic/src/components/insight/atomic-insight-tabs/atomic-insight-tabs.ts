import {css, html, LitElement} from 'lit';
import {customElement, state} from 'lit/decorators.js';
import type {InsightBindings} from '@/src/components/insight/atomic-insight-interface/atomic-insight-interface';
import {bindings} from '@/src/decorators/bindings';
import {withTailwindStyles} from '@/src/decorators/with-tailwind-styles';
import {errorGuard} from '@/src/decorators/error-guard';
import type {InitializableComponent} from '@/src/decorators/types';
import '@/src/components/common/atomic-tab-bar/atomic-tab-bar';

/**
 * The `atomic-insight-tabs` component wraps a list of `atomic-insight-tab` elements and manages their layout.
 * This is an internal component used within the Insight Panel interface.
 *
 * @internal
 * @part popover-button - The "More" button that opens the popover of the tabs that don't fit.
 * @part value-label - The label of the "More" button.
 * @part arrow-icon - The arrow icon of the "More" button.
 * @part backdrop - The backdrop behind the popover.
 * @part overflow-tabs - The list of the tabs that don't fit.
 * @part popover-tab - Each tab in the popover.
 * @slot default - The slot for `atomic-insight-tab` elements.
 */
@customElement('atomic-insight-tabs')
@bindings()
@withTailwindStyles
export class AtomicInsightTabs
  extends LitElement
  implements InitializableComponent<InsightBindings>
{
  static styles = css`
    :host {
      display: inline;
      font: inherit;
    }
  `;

  @state() public bindings!: InsightBindings;
  @state() public error?: Error;

  public initialize() {}

  private onSlotChange = () => {
    this.shadowRoot?.querySelector('atomic-tab-bar')?.requestUpdate();
  };

  @errorGuard()
  protected render() {
    return html`<atomic-tab-bar
      exportparts="popover-button, value-label, arrow-icon, backdrop, overflow-tabs, popover-tab"
      ><div role="tablist" style="display:flex;flex-direction:row;width:100%">
        <slot @slotchange=${this.onSlotChange}></slot></div
    ></atomic-tab-bar>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'atomic-insight-tabs': AtomicInsightTabs;
  }
}
