import {buildTab as buildInsightTab} from '@coveo/headless/insight';
import {html} from 'lit';
import {beforeAll, describe, expect, it, vi} from 'vitest';
import {renderInAtomicInsightInterface} from '@/vitest-utils/testing-helpers/fixtures/atomic/insight/atomic-insight-interface-fixture';
import type {AtomicInsightTab} from '@/src/components/insight/atomic-insight-tab/atomic-insight-tab';
import {addPageStyle} from '@/vitest-utils/testing-helpers/page-style';
import type {AtomicInsightTabs} from './atomic-insight-tabs';
import '@/src/components/insight/atomic-insight-tab/atomic-insight-tab';
import './atomic-insight-tabs';

vi.mock('@/src/components/common/atomic-tab-bar/atomic-tab-bar', {spy: true});
vi.mock('@coveo/headless/insight', {spy: true});

// Mock atomic-tab-popover to prevent errors
class MockTabPopover extends HTMLElement {
  async toggle() {}
  async setButtonVisibility(_isVisible: boolean) {}
  async closePopoverOnFocusOut(_event: FocusEvent) {}
}

beforeAll(() => {
  if (!customElements.get('atomic-tab-popover')) {
    customElements.define('atomic-tab-popover', MockTabPopover);
  }
});

describe('atomic-insight-tabs', () => {
  const renderInsightTabs = async ({
    slottedContent,
  }: {
    slottedContent?: ReturnType<typeof html>;
  } = {}) => {
    const {element} = await renderInAtomicInsightInterface<AtomicInsightTabs>({
      template: html`
        <atomic-insight-tabs>
          ${slottedContent ?? html`<div class="test-tab">Default Tab Content</div>`}
        </atomic-insight-tabs>
      `,
      selector: 'atomic-insight-tabs',
      bindings: (bindings) => ({
        ...bindings,
        store: {...bindings.store, onChange: vi.fn(), state: {...bindings.store?.state}},
      }),
    });

    return {
      element,
      tabBar: element.shadowRoot!.querySelector('atomic-tab-bar'),
    };
  };

  it('should be defined', () => {
    const el = document.createElement('atomic-insight-tabs');
    expect(el).toBeInstanceOf(HTMLElement);
  });

  describe('when rendering with valid props', () => {
    it('should render successfully', async () => {
      const {element} = await renderInsightTabs();
      expect(element).toBeInTheDocument();
    });

    it('should render atomic-tab-bar', async () => {
      const {tabBar} = await renderInsightTabs();
      expect(tabBar).not.toBeNull();
      expect(tabBar?.tagName.toLowerCase()).toBe('atomic-tab-bar');
    });

    it('should pass slotted content to atomic-tab-bar', async () => {
      const {element} = await renderInsightTabs({
        slottedContent: html`<div class="custom-tab">Custom Tab</div>`,
      });

      const customTab = element.querySelector('.custom-tab');
      expect(customTab).toBeTruthy();
      expect(customTab?.textContent).toBe('Custom Tab');
      expect(customTab?.classList.contains('custom-tab')).toBe(true);
      expect(customTab?.assignedSlot?.closest('[role="tablist"]')).not.toBeNull();
      expect(customTab?.assignedSlot?.getRootNode()).toBe(element.shadowRoot);
    });
  });

  describe('when initializing', () => {
    it('should initialize without errors', async () => {
      const {element} = await renderInsightTabs();
      expect(element.error).toBeUndefined();
    });

    it('should have bindings after initialization', async () => {
      const {element} = await renderInsightTabs();
      expect(element.bindings).toBeDefined();
    });
  });

  describe('with atomic-insight-tab elements', () => {
    const renderWithTabs = async () => {
      vi.mocked(buildInsightTab).mockImplementation(
        () =>
          ({
            state: {isActive: false},
            subscribe: () => () => {},
            select: vi.fn(),
          }) as unknown as ReturnType<typeof buildInsightTab>
      );
      const {element} = await renderInsightTabs({
        slottedContent: html`
          <atomic-insight-tab label="All" expression="" active></atomic-insight-tab>
          <atomic-insight-tab label="Cases" expression="@objecttype==Case"></atomic-insight-tab>
        `,
      });
      const tabs = () => Array.from(element.querySelectorAll<HTMLElement>('atomic-insight-tab'));
      await Promise.all(
        tabs().map(
          (tab) => (tab as HTMLElement & {updateComplete: Promise<unknown>}).updateComplete
        )
      );
      return {element, tabs};
    };

    it('should let atomic-tab-bar lay out the slotted tabs', async () => {
      const {tabs} = await renderWithTabs();

      await vi.waitFor(() => {
        for (const tab of tabs()) {
          expect(tab.style.order).not.toBe('');
        }
      });
    });

    it('should lay out a tab added after the first render', async () => {
      const {element, tabs} = await renderWithTabs();
      const added = document.createElement('atomic-insight-tab');
      added.setAttribute('label', 'Knowledge');
      added.setAttribute('expression', '@objecttype==Knowledge');
      element.append(added);

      await vi.waitFor(() => {
        expect(tabs()).toHaveLength(3);
        expect(added.style.order).not.toBe('');
      });
    });

    it('should move the focus between the slotted tabs with the arrow keys', async () => {
      const {tabs} = await renderWithTabs();
      const [first, second] = tabs();
      first.focus();

      first.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowRight', bubbles: true}));

      expect(document.activeElement).toBe(second);
      expect(second.tabIndex).toBe(0);
      expect(first.tabIndex).toBe(-1);

      second.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowRight', bubbles: true}));

      expect(document.activeElement).toBe(first);
    });
  });

  describe('when the slotted tabs overflow the tab bar', () => {
    const renderNarrowTabs = async () => {
      vi.mocked(buildInsightTab).mockImplementation(
        () =>
          ({
            state: {isActive: false},
            subscribe: () => () => {},
            select: vi.fn(),
          }) as unknown as ReturnType<typeof buildInsightTab>
      );
      addPageStyle(`
        atomic-insight-tabs { display: block; width: 290px; }
        atomic-insight-tab { display: inline-block; flex: none; width: 100px; }
      `);
      const {element} = await renderInsightTabs({
        slottedContent: html`
          <atomic-insight-tab label="All" expression="" active></atomic-insight-tab>
          <atomic-insight-tab label="Cases" expression="@objecttype==Case"></atomic-insight-tab>
          <atomic-insight-tab
            label="Knowledge"
            expression="@objecttype==Knowledge"
          ></atomic-insight-tab>
        `,
      });
      const tabs = Array.from(element.querySelectorAll<AtomicInsightTab>('atomic-insight-tab'));
      const tabBar = element.shadowRoot!.querySelector('atomic-tab-bar')!;
      const popoverEntries = () =>
        Array.from(
          tabBar.shadowRoot?.querySelectorAll<HTMLButtonElement>(
            'atomic-tab-popover [part="popover-tab"]'
          ) ?? []
        );
      return {tabs, popoverEntries};
    };

    it("should hide the tab that doesn't fit and list it in the popover", async () => {
      const {tabs, popoverEntries} = await renderNarrowTabs();
      const [all, cases, knowledge] = tabs;

      await vi.waitFor(() => {
        expect(knowledge.style.visibility).toBe('hidden');
        expect(popoverEntries().map((entry) => entry.title)).toEqual(['Knowledge']);
      });
      expect(all.style.visibility).toBe('visible');
      expect(cases.style.visibility).toBe('visible');
    });

    it('should let the page style the popover entries through the forwarded parts', async () => {
      addPageStyle('atomic-insight-tabs::part(popover-tab) { opacity: 0.5; }');
      const {popoverEntries} = await renderNarrowTabs();

      await vi.waitFor(() => expect(popoverEntries()).toHaveLength(1));
      expect(getComputedStyle(popoverEntries()[0]).opacity).toBe('0.5');
    });

    it('should select the overflowing tab from its popover entry', async () => {
      const {tabs, popoverEntries} = await renderNarrowTabs();
      const knowledge = tabs[2];

      await vi.waitFor(() => expect(popoverEntries()).toHaveLength(1));
      popoverEntries()[0].click();

      expect(knowledge.tab.select).toHaveBeenCalledOnce();
    });
  });
});
