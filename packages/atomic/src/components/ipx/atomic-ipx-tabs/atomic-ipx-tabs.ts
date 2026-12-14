import {css, html, LitElement} from 'lit';
import {customElement, state} from 'lit/decorators.js';
import type {Bindings} from '@/src/components/search/atomic-search-interface/atomic-search-interface';
import {bindings} from '@/src/decorators/bindings';
import {withTailwindStyles} from '@/src/decorators/with-tailwind-styles';
import {errorGuard} from '@/src/decorators/error-guard';
import type {InitializableComponent} from '@/src/decorators/types';
import '@/src/components/common/atomic-tab-bar/atomic-tab-bar';

/**
 * @internal
 * The `atomic-ipx-tabs` component is a wrapper around `atomic-tab-bar` for IPX interfaces.
 *
 * @part popover-button - The "More" button that opens the popover of the tabs that don't fit.
 * @part value-label - The label of the "More" button.
 * @part arrow-icon - The arrow icon of the "More" button.
 * @part backdrop - The backdrop behind the popover.
 * @part overflow-tabs - The list of the tabs that don't fit.
 * @part popover-tab - Each tab in the popover.
 * @slot default - The tab elements to display within the tab bar.
 */
@customElement('atomic-ipx-tabs')
@bindings()
@withTailwindStyles
export class AtomicIpxTabs extends LitElement implements InitializableComponent<Bindings> {
  static styles = css`
    :host {
      display: inline;
      font: inherit;
    }
  `;

  @state() public bindings!: Bindings;
  @state() public error?: Error;

  public initialize() {}

  private onSlotChange = () => {
    this.shadowRoot?.querySelector('atomic-tab-bar')?.requestUpdate();
  };

  @errorGuard()
  render() {
    return html`<atomic-tab-bar
      exportparts="popover-button, value-label, arrow-icon, backdrop, overflow-tabs, popover-tab"
      ><div role="tablist" style="display:flex;flex-direction:row;width:100%">
        <slot @slotchange=${this.onSlotChange}></slot></div
    ></atomic-tab-bar>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'atomic-ipx-tabs': AtomicIpxTabs;
  }
}
