import {buildRecentQueriesList} from '@coveo/headless';
import {html, type TemplateResult} from 'lit';
import {ifDefined} from 'lit/directives/if-defined.js';
import {beforeEach, describe, expect, it, type MockInstance, vi} from 'vitest';
import {page} from 'vitest/browser';
import {buildCustomEvent} from '@/src/utils/event-utils';
import {fixture} from '@/vitest-utils/testing-helpers/fixture';
import {renderInAtomicSearchBox} from '@/vitest-utils/testing-helpers/fixtures/atomic/search/atomic-search-box-fixture';
import {buildFakeRecentQueriesList} from '@/vitest-utils/testing-helpers/fixtures/headless/search/recent-queries-list-controller';
import type {AtomicSearchBoxRecentQueries} from './atomic-search-box-recent-queries';
import './atomic-search-box-recent-queries';
import {
  DATA_URL_ICON,
  displaySuggestionIcons,
  iconSvgs,
} from '@/vitest-utils/testing-helpers/testing-utils/suggestion-icons';

vi.mock('@coveo/headless', {spy: true});

describe('atomic-search-box-recent-queries', () => {
  beforeEach(() => {
    vi.mocked(buildRecentQueriesList).mockReturnValue(buildFakeRecentQueriesList());
  });

  const renderElements = async (bindings: {} = {}, maxWithoutQuery?: number) => {
    const {element, searchBox} = await renderInAtomicSearchBox<AtomicSearchBoxRecentQueries>({
      template: html`<atomic-search-box-recent-queries
        max-without-query=${ifDefined(maxWithoutQuery)}
      ></atomic-search-box-recent-queries>`,
      selector: 'atomic-search-box-recent-queries',
      bindings: {
        ...bindings,
      },
    });
    return {element, searchBox};
  };

  describe('when outside of a search box', () => {
    let consoleErrorSpy: MockInstance;
    let element: AtomicSearchBoxRecentQueries;

    beforeEach(async () => {
      consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      element = await fixture(
        html`<atomic-search-box-recent-queries></atomic-search-box-recent-queries>`
      );
    });

    it('should log an error in the console', () => {
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        new Error(
          'The "atomic-search-box-recent-queries" component was not handled, as it is not a child of the following elements: atomic-search-box'
        ),
        element
      );
    });

    it('should display an error component', async () => {
      await expect
        .element(page.getByText('atomic-search-box-recent-queries component error'))
        .toBeInTheDocument();
    });
  });

  describe('when inside a search box', () => {
    let dispatchSpy: MockInstance;
    let element: AtomicSearchBoxRecentQueries;

    beforeEach(async () => {
      dispatchSpy = vi.spyOn(HTMLElement.prototype, 'dispatchEvent');
      ({element} = await renderElements());
    });

    it('should be properly defined as a custom element', () => {
      expect(customElements.get('atomic-search-box-recent-queries')).toBeDefined();
    });

    it('should render with default properties', () => {
      expect(element.maxWithQuery).toBe(3);
      expect(element.maxWithoutQuery).toBeUndefined();
      expect(element.icon).toBeUndefined();
    });

    it('should set maxWithoutQuery when provided', async () => {
      const {element: elementWithMax} = await renderElements({}, 5);
      expect(elementWithMax.maxWithoutQuery).toBe(5);
    });

    it('should reflect properties to attributes', async () => {
      const {element: elementWithReflection} = await renderElements({}, 8);
      expect(elementWithReflection.getAttribute('max-without-query')).toBe('8');
    });

    it('should handle undefined maxWithoutQuery properly', () => {
      expect(element.maxWithoutQuery).toBeUndefined();
      expect(element.getAttribute('max-without-query')).toBe(null);
    });

    it('should dispatch the searchBoxSuggestion/register event', async () => {
      const event = buildCustomEvent('atomic/searchBoxSuggestion/register', vi.fn());
      expect(dispatchSpy).toHaveBeenCalledWith(event);
    });

    it('should dispatch custom event with buildCustomEvent', () => {
      const customEvent = buildCustomEvent('atomic/searchBoxRecentQueries/register', {
        element,
        recentQueriesList: expect.any(Object),
      });
      expect(customEvent).toBeInstanceOf(CustomEvent);
    });
  });

  describe('with an <svg slot="icon"> child', () => {
    const renderWithIcon = async ({
      children,
      icon,
      engine,
    }: {children?: TemplateResult; icon?: string; engine?: unknown} = {}) => {
      const {element} = await renderInAtomicSearchBox<AtomicSearchBoxRecentQueries>({
        template: html`<atomic-search-box-recent-queries .icon=${icon}
          >${children}</atomic-search-box-recent-queries
        >`,
        selector: 'atomic-search-box-recent-queries',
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

    describe('when a displayed recent query no longer matches the search box value', () => {
      const displayApple = async () => {
        vi.mocked(buildRecentQueriesList).mockReturnValue(
          buildFakeRecentQueriesList({queries: ['apple', 'banana']})
        );
        const element = await renderWithIcon({
          children: html`<svg slot="icon"><circle r="1"></circle></svg>`,
        });
        const displayed = element.initialize().renderItems();
        vi.mocked(element.bindings.getSuggestionElements).mockReturnValue(displayed);
        const {searchBoxController} = element.bindings;
        element.bindings = {
          ...element.bindings,
          searchBoxController: {
            ...searchBoxController,
            state: {...searchBoxController.state, value: 'apple'},
          } as typeof searchBoxController,
        };
        const iconOf = (query: string) =>
          (displayed.find((item) => item.query === query)!.content as HTMLElement).querySelector(
            'atomic-icon'
          )!;
        return {element, iconOf};
      };

      it('should not render it anymore', async () => {
        const {element} = await displayApple();

        expect(
          element
            .initialize()
            .renderItems()
            .map(({query}) => query)
        ).not.toContain('banana');
      });

      it('should replace its icon when the svg changes', async () => {
        const {element, iconOf} = await displayApple();

        element.querySelector('circle')!.setAttribute('r', '2');
        await new Promise((resolve) => setTimeout(resolve, 0));

        for (const query of ['apple', 'banana']) {
          expect(iconOf(query).querySelector(':scope > svg > circle')).toHaveAttribute('r', '2');
        }
      });

      it('should remove its icon when the svg is removed', async () => {
        const {element, iconOf} = await displayApple();

        element.querySelector('svg')!.remove();
        await new Promise((resolve) => setTimeout(resolve, 0));

        for (const query of ['apple', 'banana']) {
          expect(iconOf(query).querySelector(':scope > svg')).toBeNull();
        }
      });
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
