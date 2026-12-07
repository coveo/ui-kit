import {loadQuerySuggestActions} from '@coveo/headless';
import {html, type TemplateResult} from 'lit';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import {renderInAtomicSearchBox} from '@/vitest-utils/testing-helpers/fixtures/atomic/search/atomic-search-box-fixture';
import {renderInAtomicSearchInterface} from '@/vitest-utils/testing-helpers/fixtures/atomic/search/atomic-search-interface-fixture';
import type {AtomicSearchBoxQuerySuggestions} from './atomic-search-box-query-suggestions';
import './atomic-search-box-query-suggestions';
import {
  DATA_URL_ICON,
  displaySuggestionIcons,
  iconSvgs,
} from '@/vitest-utils/testing-helpers/testing-utils/suggestion-icons';

vi.mock('@coveo/headless', {spy: true});

describe('atomic-search-box-query-suggestions', () => {
  const renderSearchBoxQuerySuggestions = async (
    props: {maxWithQuery?: number; maxWithoutQuery?: number; icon?: string} = {}
  ) => {
    const template = html`
      <atomic-search-box-query-suggestions
        .maxWithQuery="${props.maxWithQuery ?? 3}"
        .maxWithoutQuery="${props.maxWithoutQuery}"
        .icon="${props.icon ?? ''}"
      >
      </atomic-search-box-query-suggestions>
    `;

    const {element} = await renderInAtomicSearchInterface<AtomicSearchBoxQuerySuggestions>({
      template,
      selector: 'atomic-search-box-query-suggestions',
    });

    await element.updateComplete;

    return {element};
  };

  it('should render with default properties', async () => {
    const {element} = await renderSearchBoxQuerySuggestions();

    expect(element).toBeDefined();
    expect(element.maxWithQuery).toBe(3);
    expect(element.maxWithoutQuery).toBeUndefined();
    expect(element.icon).toBe('');
  });

  it('should render with custom properties', async () => {
    const {element} = await renderSearchBoxQuerySuggestions({
      maxWithQuery: 5,
      maxWithoutQuery: 2,
      icon: 'custom-icon.svg',
    });

    expect(element.maxWithQuery).toBe(5);
    expect(element.maxWithoutQuery).toBe(2);
    expect(element.icon).toBe('custom-icon.svg');
  });

  it('should reflect properties to attributes', async () => {
    const {element} = await renderSearchBoxQuerySuggestions({
      maxWithQuery: 8,
      maxWithoutQuery: 3,
    });

    expect(element.getAttribute('max-with-query')).toBe('8');
    expect(element.getAttribute('max-without-query')).toBe('3');
  });

  it('should handle undefined maxWithoutQuery properly', async () => {
    const {element} = await renderSearchBoxQuerySuggestions({
      maxWithQuery: 5,
    });

    expect(element.maxWithQuery).toBe(5);
    expect(element.maxWithoutQuery).toBeUndefined();
    expect(element.getAttribute('max-without-query')).toBe(null);
  });

  it('should render nothing (hidden component)', async () => {
    const {element} = await renderSearchBoxQuerySuggestions();

    // This component shows an error when not inside a search box, but that's expected
    expect(element.shadowRoot?.innerHTML).toContain('<!---->');
  });

  it('should be properly defined as a custom element', () => {
    expect(customElements.get('atomic-search-box-query-suggestions')).toBeDefined();
  });

  describe('with an <svg slot="icon"> child', () => {
    beforeEach(() => {
      vi.mocked(loadQuerySuggestActions).mockReturnValue({
        registerQuerySuggest: vi.fn(),
        fetchQuerySuggestions: vi.fn(),
      } as unknown as ReturnType<typeof loadQuerySuggestActions>);
    });

    const renderWithIcon = async ({
      children,
      icon,
      engine,
    }: {children?: TemplateResult; icon?: string; engine?: unknown} = {}) => {
      const {element} = await renderInAtomicSearchBox<AtomicSearchBoxQuerySuggestions>({
        template: html`<atomic-search-box-query-suggestions .icon=${icon}
          >${children}</atomic-search-box-query-suggestions
        >`,
        selector: 'atomic-search-box-query-suggestions',
        bindings: {
          getSuggestions: vi.fn(() => Array(2)),
          searchBoxController: {
            state: {value: '', suggestions: [{highlightedValue: 'query', rawValue: 'query'}]},
            selectSuggestion: vi.fn(),
          } as never,
          ...(engine ? {engine: engine as never} : {}),
        },
      });
      return element;
    };

    it('should draw a clone of the svg in the icon of each suggestion', async () => {
      const element = await renderWithIcon({
        children: html`<svg slot="icon" data-testid="custom"></svg>`,
      });
      const source = element.querySelector('[data-testid="custom"]');
      const svgs = element
        .initialize()
        .renderItems()
        .map((item) => (item.content as HTMLElement).querySelector('atomic-icon'))
        .filter((icon) => icon !== null)
        .map((icon) => icon.querySelector(':scope > svg'));

      expect(svgs.length).toBeGreaterThan(0);
      for (const svg of svgs) {
        expect(svg).toHaveAttribute('data-testid', 'custom');
        expect(svg).not.toBe(source);
      }
    });

    it('should replace the icon of the displayed suggestions when the svg changes', async () => {
      const element = await renderWithIcon({
        children: html`<svg slot="icon"><circle r="1"></circle></svg>`,
      });
      const displayed = element.initialize().renderItems();
      vi.mocked(element.bindings.getSuggestionElements).mockReturnValue(displayed);

      element.querySelector('circle')!.setAttribute('r', '2');
      await new Promise((resolve) => setTimeout(resolve, 0));

      const circles = displayed.map((item) =>
        (item.content as HTMLElement).querySelector('atomic-icon > svg > circle')
      );
      expect(circles.length).toBeGreaterThan(0);
      for (const circle of circles) {
        expect(circle).toHaveAttribute('r', '2');
      }
    });

    it.each([
      ['the default icon', undefined],
      ['a URL icon', DATA_URL_ICON],
    ])(
      'should keep the svg that atomic-icon renders from %s when reconnected without a slotted svg',
      async (_, icon) => {
        const element = await renderWithIcon({icon});
        const displayed = element.initialize().renderItems();
        vi.mocked(element.bindings.getSuggestionElements).mockReturnValue(displayed);
        const icons = await displaySuggestionIcons(displayed);
        const ownSvgs = icons.map((atomicIcon) => iconSvgs(atomicIcon)[0]);

        const parent = element.parentNode!;
        element.remove();
        parent.appendChild(element);
        await new Promise((resolve) => setTimeout(resolve, 0));

        expect(icons.map((atomicIcon) => iconSvgs(atomicIcon)[0])).toEqual(ownSvgs);
      }
    );

    it('should log an error once when icon is a stringified SVG', async () => {
      const engine = {dispatch: vi.fn(), logger: {warn: vi.fn(), error: vi.fn()}};
      await renderWithIcon({icon: '<svg>custom</svg>', engine});

      expect(engine.logger.error).toHaveBeenCalledExactlyOnceWith(
        expect.stringContaining('<svg slot="icon">')
      );
    });

    it('should not log an error when icon is an assets:// value', async () => {
      const engine = {dispatch: vi.fn(), logger: {warn: vi.fn(), error: vi.fn()}};
      await renderWithIcon({icon: 'assets://search', engine});

      expect(engine.logger.error).not.toHaveBeenCalled();
    });
  });
});
