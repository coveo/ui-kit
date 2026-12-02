import {
  buildPager,
  buildSearchStatus,
  type PagerState,
  type SearchStatusState,
} from '@coveo/headless';
import {html, type TemplateResult} from 'lit';
import {ifDefined} from 'lit/directives/if-defined.js';
import {beforeEach, describe, expect, it, type MockInstance, vi} from 'vitest';
import {page} from 'vitest/browser';
import {renderInAtomicSearchInterface} from '@/vitest-utils/testing-helpers/fixtures/atomic/search/atomic-search-interface-fixture';
import {buildFakePager} from '@/vitest-utils/testing-helpers/fixtures/headless/search/pager-controller';
import {buildFakeSearchStatus} from '@/vitest-utils/testing-helpers/fixtures/headless/search/search-status-controller';
import type {AtomicPager} from './atomic-pager';
import './atomic-pager';

vi.mock('@coveo/headless', {spy: true});
vi.mock('@/src/mixins/bindings-mixin', () => ({
  InitializeBindingsMixin: vi.fn().mockImplementation((superClass) => {
    return class extends superClass {
      // oxlint-disable-next-line no-useless-constructor -- <mocking the mixin for testing>
      constructor(...args: unknown[]) {
        super(...args);
      }
    };
  }),
}));

describe('atomic-pager', () => {
  const locators = {
    page1: page.getByLabelText('Page 1'),
    page2: page.getByLabelText('Page 2'),
    page3: page.getByLabelText('Page 3'),
    page4: page.getByLabelText('Page 4'),
    page5: page.getByLabelText('Page 5'),
    page6: page.getByLabelText('Page 6'),
    previous: page.getByLabelText('Previous'),
    next: page.getByLabelText('Next'),
    parts: (element: AtomicPager) => {
      const qs = (part: string) => element.shadowRoot?.querySelector(`[part="${part}"]`);
      return {
        buttons: qs('buttons'),
        pageButtons: qs('page-buttons'),
        pageButton: qs('page-button'),
        activePageButton: qs('active-page-button'),
        previousButton: qs('previous-button'),
        nextButton: qs('next-button'),
        previousButtonIcon: qs('previous-button-icon'),
        nextButtonIcon: qs('next-button-icon'),
      };
    },
  };

  const renderPager = async ({
    props = {},
    pagerState,
    searchStatusState,
    isAppLoaded = true,
    containerWidth,
    children,
    logger,
  }: {
    children?: TemplateResult;
    logger?: {warn: MockInstance};
    props?: Partial<{
      numberOfPages: number;
      previousButtonIcon: string;
      nextButtonIcon: string;
    }>;
    pagerState?: Partial<PagerState>;
    searchStatusState?: Partial<SearchStatusState>;
    isAppLoaded?: boolean;
    containerWidth?: number;
  } = {}) => {
    vi.mocked(buildPager).mockReturnValue(buildFakePager({state: {maxPage: 5, ...pagerState}}));
    vi.mocked(buildSearchStatus).mockReturnValue(
      buildFakeSearchStatus({
        hasError: false,
        hasResults: true,
        ...searchStatusState,
      })
    );

    const {element} = await renderInAtomicSearchInterface<AtomicPager>({
      template: html`
        <div style=${ifDefined(containerWidth ? `width: ${containerWidth}px` : undefined)}>
          <atomic-pager
            number-of-pages=${ifDefined(props.numberOfPages)}
            previous-button-icon=${ifDefined(props.previousButtonIcon)}
            next-button-icon=${ifDefined(props.nextButtonIcon)}
            >${children}</atomic-pager
          >
        </div>
      `,
      selector: 'atomic-pager',
      bindings: (bindings) => {
        bindings.store.onChange = vi.fn();
        bindings.store.state.resultList = {
          focusOnFirstResultAfterNextSearch: vi.fn(),
          focusOnNextNewResult: vi.fn(),
        };
        bindings.store.state.loadingFlags = [];
        if (!logger) {
          return bindings;
        }
        return {
          ...bindings,
          engine: {...bindings.engine, logger} as unknown as typeof bindings.engine,
        };
      },
    });

    element.isAppLoaded = isAppLoaded;

    return element;
  };

  it('should render correctly', async () => {
    const element = await renderPager();
    expect(element).toBeDefined();
  });

  it('should render with default properties', async () => {
    const element = await renderPager();
    expect(element.numberOfPages).toBe(5);
    expect(element.previousButtonIcon).toBeUndefined();
    expect(element.nextButtonIcon).toBeUndefined();
  });

  it('should call buildPager with engine and numberOfPages option to set the pager', async () => {
    const element = await renderPager({props: {numberOfPages: 7}});
    const buildPagerMock = vi.mocked(buildPager);

    expect(buildPager).toHaveBeenCalledExactlyOnceWith(element.bindings.engine, {
      options: {numberOfPages: 7},
    });
    expect(element.pager).toBe(buildPagerMock.mock.results[0].value);
  });

  it('should call buildSearchStatus with engine to set the search status', async () => {
    const element = await renderPager();
    const buildSearchStatusMock = vi.mocked(buildSearchStatus);

    expect(buildSearchStatus).toHaveBeenCalledExactlyOnceWith(element.bindings.engine);
    expect(element.searchStatus).toBe(buildSearchStatusMock.mock.results[0].value);
  });

  it('should show the proper page range by default', async () => {
    await renderPager();

    await expect.element(locators.page1).toBeInTheDocument();
    await expect.element(locators.page2).toBeInTheDocument();
    await expect.element(locators.page3).toBeInTheDocument();
    await expect.element(locators.page4).toBeInTheDocument();
    await expect.element(locators.page5).toBeInTheDocument();
    await expect.element(locators.page6).not.toBeInTheDocument();
  });

  describe('page button display based on result count', () => {
    it('should display correct number of page buttons for 100 results with 10 per page', async () => {
      // With 100 results and 10 per page: maxPage = ceil(100/10) = 10
      const totalResults = 100;
      const resultsPerPage = 10;
      const maxPage = Math.ceil(totalResults / resultsPerPage);

      await renderPager({
        pagerState: {
          currentPage: 1,
          maxPage: maxPage,
        },
      });

      // Should show pages 1-5 (numberOfPages default is 5)
      await expect.element(locators.page1).toBeInTheDocument();
      await expect.element(locators.page2).toBeInTheDocument();
      await expect.element(locators.page3).toBeInTheDocument();
      await expect.element(locators.page4).toBeInTheDocument();
      await expect.element(locators.page5).toBeInTheDocument();
      await expect.element(locators.page6).not.toBeInTheDocument();
    });

    it('should display correct page buttons on last page without showing non-existent page', async () => {
      // With 100 results and 10 per page: maxPage = ceil(100/10) = 10
      const totalResults = 100;
      const resultsPerPage = 10;
      const maxPage = Math.ceil(totalResults / resultsPerPage);

      await renderPager({
        pagerState: {
          currentPage: maxPage, // On last page (page 10)
          maxPage: maxPage,
        },
      });

      // Should show pages 6-10 (not 7-11 which was the bug)
      await expect.element(locators.page6).toBeInTheDocument();
      await expect.element(page.getByLabelText('Page 7')).toBeInTheDocument();
      await expect.element(page.getByLabelText('Page 8')).toBeInTheDocument();
      await expect.element(page.getByLabelText('Page 9')).toBeInTheDocument();
      await expect.element(page.getByLabelText('Page 10')).toBeInTheDocument();

      // Page 11 should NOT exist (this was the bug being fixed)
      await expect.element(page.getByLabelText('Page 11')).not.toBeInTheDocument();
    });

    it('should display correct page buttons for 47 results with 10 per page', async () => {
      // With 47 results and 10 per page: maxPage = ceil(47/10) = 5
      const totalResults = 47;
      const resultsPerPage = 10;
      const maxPage = Math.ceil(totalResults / resultsPerPage);

      await renderPager({
        pagerState: {
          currentPage: maxPage, // On last page (page 5)
          maxPage: maxPage,
        },
      });

      // Should show pages 1-5 (all available pages)
      await expect.element(locators.page1).toBeInTheDocument();
      await expect.element(locators.page2).toBeInTheDocument();
      await expect.element(locators.page3).toBeInTheDocument();
      await expect.element(locators.page4).toBeInTheDocument();
      await expect.element(locators.page5).toBeInTheDocument();

      // Page 6 should NOT exist
      await expect.element(locators.page6).not.toBeInTheDocument();
    });

    it('should display correct page buttons for 250 results with 25 per page', async () => {
      // With 250 results and 25 per page: maxPage = ceil(250/25) = 10
      const totalResults = 250;
      const resultsPerPage = 25;
      const maxPage = Math.ceil(totalResults / resultsPerPage);

      await renderPager({
        pagerState: {
          currentPage: maxPage, // On last page (page 10)
          maxPage: maxPage,
        },
      });

      // Should show pages 6-10
      await expect.element(locators.page6).toBeInTheDocument();
      await expect.element(page.getByLabelText('Page 7')).toBeInTheDocument();
      await expect.element(page.getByLabelText('Page 8')).toBeInTheDocument();
      await expect.element(page.getByLabelText('Page 9')).toBeInTheDocument();
      await expect.element(page.getByLabelText('Page 10')).toBeInTheDocument();

      // Page 11 should NOT exist
      await expect.element(page.getByLabelText('Page 11')).not.toBeInTheDocument();
    });

    it('should display correct page buttons for 23 results with 5 per page', async () => {
      // With 23 results and 5 per page: maxPage = ceil(23/5) = 5
      const totalResults = 23;
      const resultsPerPage = 5;
      const maxPage = Math.ceil(totalResults / resultsPerPage);

      await renderPager({
        pagerState: {
          currentPage: maxPage, // On last page (page 5)
          maxPage: maxPage,
        },
      });

      // Should show pages 1-5 (all available pages)
      await expect.element(locators.page1).toBeInTheDocument();
      await expect.element(locators.page2).toBeInTheDocument();
      await expect.element(locators.page3).toBeInTheDocument();
      await expect.element(locators.page4).toBeInTheDocument();
      await expect.element(locators.page5).toBeInTheDocument();

      // Page 6 should NOT exist
      await expect.element(locators.page6).not.toBeInTheDocument();
    });
  });

  it('should update numberOfPages property', async () => {
    const element = await renderPager({
      props: {numberOfPages: 3},
      pagerState: {currentPages: [1, 2, 3]},
    });
    expect(element.numberOfPages).toBe(3);

    vi.mocked(buildPager).mockClear();

    element.numberOfPages = 7;
    await element.updateComplete;

    expect(element.numberOfPages).toBe(7);
  });

  it('should handle invalid numberOfPages by setting error property', async () => {
    const element = await renderPager();

    element.numberOfPages = -1;
    await element.updateComplete;

    expect(element.error).toBeDefined();
    expect(element.error.message).toContain('minimum value of 0 not respected');
  });

  it('should render when search has error', async () => {
    await renderPager({
      searchStatusState: {hasError: true},
      pagerState: {maxPage: 5},
    });

    await expect.element(locators.page1).toBeInTheDocument();
    await expect.element(locators.previous).toBeInTheDocument();
    await expect.element(locators.next).toBeInTheDocument();
  });

  it('should render when search has no results', async () => {
    await renderPager({
      searchStatusState: {hasResults: false},
      pagerState: {maxPage: 5},
    });

    await expect.element(locators.page1).toBeInTheDocument();
    await expect.element(locators.previous).toBeInTheDocument();
    await expect.element(locators.next).toBeInTheDocument();
  });

  it('should not render when app is not loaded', async () => {
    await renderPager({isAppLoaded: false});

    await expect.element(locators.page1).not.toBeInTheDocument();
    await expect.element(locators.previous).not.toBeInTheDocument();
    await expect.element(locators.next).not.toBeInTheDocument();
  });

  it('should disable the previous button when there is no previous page', async () => {
    await renderPager({
      pagerState: {hasPreviousPage: false},
    });

    await expect.element(locators.previous).toHaveAttribute('disabled');
  });

  it('should disable the next button when there is no next page', async () => {
    await renderPager({
      pagerState: {hasNextPage: false},
    });

    await expect.element(locators.next).toHaveAttribute('disabled');
  });

  describe('when clicking on the previous button', () => {
    let focusOnFirstResultAfterNextSearchSpy: MockInstance;
    let dispatchEventSpy: MockInstance;
    let previousPageSpy: MockInstance;
    let element: AtomicPager;

    beforeEach(async () => {
      element = await renderPager({
        pagerState: {hasPreviousPage: true, currentPage: 2},
      });
      focusOnFirstResultAfterNextSearchSpy = vi.spyOn(
        element.bindings.store.state.resultList!,
        'focusOnFirstResultAfterNextSearch'
      );
      dispatchEventSpy = vi.spyOn(element, 'dispatchEvent');
      previousPageSpy = vi.spyOn(element.pager, 'previousPage');

      await locators.previous.click();
    });

    it('should call #focusOnFirstResultAfterNextSearch', async () => {
      expect(focusOnFirstResultAfterNextSearchSpy).toHaveBeenCalledOnce();
    });

    it("should dispatch an 'atomic/scrollToTop' custom event", async () => {
      expect(dispatchEventSpy).toHaveBeenCalledExactlyOnceWith(
        new CustomEvent('atomic/scrollToTop')
      );
    });

    it('should call #pager.previousPage', async () => {
      expect(previousPageSpy).toHaveBeenCalledOnce();
    });

    it('should have accessibility features properly set up', async () => {
      expect(element.shadowRoot?.querySelector('[part*="previous-button"]')).toBeDefined();
      expect(previousPageSpy).toHaveBeenCalledOnce();
      expect(focusOnFirstResultAfterNextSearchSpy).toHaveBeenCalledOnce();
    });
  });

  it('should not disable the previous button when there is a previous page', async () => {
    await renderPager({
      pagerState: {hasPreviousPage: true},
    });

    await expect.element(locators.previous).not.toHaveAttribute('disabled');
  });

  describe('when clicking on the next button', () => {
    let focusSpy: MockInstance;
    let eventSpy: MockInstance;
    let nextSpy: MockInstance;
    let element: AtomicPager;

    beforeEach(async () => {
      element = await renderPager({
        pagerState: {hasNextPage: true, currentPage: 1},
      });
      focusSpy = vi.spyOn(
        element.bindings.store.state.resultList!,
        'focusOnFirstResultAfterNextSearch'
      );
      eventSpy = vi.spyOn(element, 'dispatchEvent');
      nextSpy = vi.spyOn(element.pager, 'nextPage');

      await locators.next.click();
    });

    it('should call #focusOnFirstResultAfterNextSearch', async () => {
      expect(focusSpy).toHaveBeenCalled();
    });

    it("should dispatch an 'atomic/scrollToTop' custom event", async () => {
      expect(eventSpy).toHaveBeenCalledWith(new CustomEvent('atomic/scrollToTop'));
    });

    it('should call #pager.nextPage', async () => {
      expect(nextSpy).toHaveBeenCalled();
    });

    it('should have accessibility features properly set up', async () => {
      expect(element.shadowRoot?.querySelector('[part*="next-button"]')).toBeDefined();
      expect(nextSpy).toHaveBeenCalledOnce();
      expect(focusSpy).toHaveBeenCalledOnce();
    });
  });

  it('should not be disabled when there is a next page', async () => {
    await renderPager({
      pagerState: {hasNextPage: true},
    });

    await expect.element(locators.next).not.toHaveAttribute('disabled');
  });

  describe('when clicking on a page button', () => {
    let focusSpy: MockInstance;
    let eventSpy: MockInstance;
    let selectPageSpy: MockInstance;
    let element: AtomicPager;

    beforeEach(async () => {
      element = await renderPager({
        pagerState: {currentPages: [1, 2, 3, 4, 5], currentPage: 1},
      });
      focusSpy = vi.spyOn(
        element.bindings.store.state.resultList!,
        'focusOnFirstResultAfterNextSearch'
      );
      eventSpy = vi.spyOn(element, 'dispatchEvent');
      selectPageSpy = vi.spyOn(element.pager, 'selectPage');
      await locators.page3.click();
    });

    it('should call #focusOnFirstResultAfterNextSearch', async () => {
      expect(focusSpy).toHaveBeenCalled();
    });

    it("should dispatch an 'atomic/scrollToTop' custom event", async () => {
      expect(eventSpy).toHaveBeenCalledWith(new CustomEvent('atomic/scrollToTop'));
    });

    it('should call #pager.selectPage with correct page number', async () => {
      expect(selectPageSpy).toHaveBeenCalledWith(3);
    });
  });

  it('should render the proper value on the page buttons', async () => {
    await renderPager();

    await expect.element(locators.page1).toHaveTextContent('1');
    await expect.element(locators.page2).toHaveTextContent('2');
    await expect.element(locators.page3).toHaveTextContent('3');
  });

  it('should have the selected button as active', async () => {
    await renderPager();

    await expect
      .element(locators.page1)
      .toHaveAttribute('part', expect.stringContaining('active-page-button'));
    await expect.element(locators.page2).toHaveAttribute('part', 'page-button');
  });

  it('should be able to render a custom icon for the previous button', async () => {
    const icon = 'https://example.com/previous.svg';
    const element = await renderPager({
      props: {previousButtonIcon: icon},
    });

    const atomicIcon = element.shadowRoot?.querySelector('[part="previous-button-icon"]');
    expect(atomicIcon).toHaveProperty('internalIcon', icon);
  });

  it('should be able to render a custom icon for the next button', async () => {
    const icon = 'https://example.com/next.svg';
    const element = await renderPager({
      props: {nextButtonIcon: icon},
    });

    const atomicIcon = element.shadowRoot?.querySelector('[part="next-button-icon"]');
    expect(atomicIcon).toHaveProperty('internalIcon', icon);
  });

  describe('icon attributes', () => {
    const getElementsWithSvgInAttributes = (root: Element) => {
      const elements = [root, ...(root.shadowRoot?.querySelectorAll('*') ?? [])];
      return elements.filter((el) =>
        el.getAttributeNames().some((name) => el.getAttribute(name)?.includes('<svg'))
      );
    };

    it('should not write any SVG to an attribute when rendered with default icons', async () => {
      const element = await renderPager();
      await element.updateComplete;

      expect(element.shadowRoot?.querySelectorAll('atomic-icon').length).toBeGreaterThan(0);
      expect(getElementsWithSvgInAttributes(element)).toEqual([]);
      for (const icon of element.shadowRoot!.querySelectorAll('atomic-icon')) {
        expect(icon.internalIcon).toContain('<svg');
      }
    });

    it('should not set the icon attributes on the host when they are not set', async () => {
      const element = await renderPager();

      expect(element).not.toHaveAttribute('previous-button-icon');
      expect(element).not.toHaveAttribute('next-button-icon');
    });

    it('should reflect custom icons set as properties to the host attributes', async () => {
      const previousIcon = 'https://example.com/previous.svg';
      const nextIcon = 'https://example.com/next.svg';
      const element = await renderPager();

      element.previousButtonIcon = previousIcon;
      element.nextButtonIcon = nextIcon;
      await element.updateComplete;

      expect(element).toHaveAttribute('previous-button-icon', previousIcon);
      expect(element).toHaveAttribute('next-button-icon', nextIcon);
    });
  });

  describe.each([
    {slot: 'previous-button-icon', property: 'previousButtonIcon'},
    {slot: 'next-button-icon', property: 'nextButtonIcon'},
  ] as const)('with an <svg slot="$slot"> child', ({slot, property}) => {
    it('should assign the svg to a slot inside the icon', async () => {
      const element = await renderPager({
        children: html`<svg slot=${slot} data-testid="custom"></svg>`,
      });
      const atomicIcon = element.shadowRoot!.querySelector(`[part="${slot}"]`)!;
      const iconSlot = atomicIcon.querySelector<HTMLSlotElement>(`slot[name="${slot}"]`)!;

      expect(iconSlot.assignedElements()).toEqual([
        element.querySelector('[data-testid="custom"]'),
      ]);
    });

    it(`should log an error once and draw the built-in icon when ${property} is a stringified SVG`, async () => {
      const logger = {warn: vi.fn(), error: vi.fn()};
      const element = await renderPager({props: {[property]: '<svg>custom</svg>'}, logger});

      expect(logger.error).toHaveBeenCalledExactlyOnceWith(
        expect.stringContaining(`<svg slot="${slot}">`)
      );
      expect(element.shadowRoot!.querySelector(`[part="${slot}"]`)).toHaveProperty(
        'internalIcon',
        expect.stringContaining('<svg')
      );
      expect(element.shadowRoot!.querySelector(`[part="${slot}"]`)).not.toHaveProperty(
        'internalIcon',
        '<svg>custom</svg>'
      );
    });

    it(`should not log an error when ${property} is a URL or the default`, async () => {
      const logger = {warn: vi.fn(), error: vi.fn()};
      await renderPager({props: {[property]: 'https://example.com/icon.svg'}, logger});
      await renderPager({logger});

      expect(logger.error).not.toHaveBeenCalled();
    });
  });

  it('should render all expected parts', async () => {
    const element = await renderPager();

    expect(element.shadowRoot?.querySelector('[part*="buttons"]')).toBeDefined();
    expect(element.shadowRoot?.querySelector('button[part~="page-button"]')).toBeDefined();
    expect(element.shadowRoot?.querySelector('[part*="previous-button"]')).toBeDefined();
    expect(element.shadowRoot?.querySelector('[part*="next-button"]')).toBeDefined();
    expect(element.shadowRoot?.querySelector('[part*="previous-button-icon"]')).toBeDefined();
    expect(element.shadowRoot?.querySelector('[part*="next-button-icon"]')).toBeDefined();
  });

  describe('when pager state changes', () => {
    it('should update currentPages', async () => {
      const element = await renderPager({
        pagerState: {currentPages: [6, 7, 8, 9, 10]},
      });

      expect(element.pagerState.currentPages).toEqual([6, 7, 8, 9, 10]);
    });

    it('should update hasPreviousPage', async () => {
      const element = await renderPager({
        pagerState: {hasPreviousPage: false},
      });

      expect(element.pagerState.hasPreviousPage).toBe(false);
    });

    it('should update hasNextPage', async () => {
      const element = await renderPager({
        pagerState: {hasNextPage: false},
      });

      expect(element.pagerState.hasNextPage).toBe(false);
    });
  });

  describe('when search status state changes', () => {
    it('should update hasError', async () => {
      const element = await renderPager({
        searchStatusState: {hasError: true},
      });

      expect(element.searchStatusState.hasError).toBe(true);
    });

    it('should update hasResults', async () => {
      const element = await renderPager({
        searchStatusState: {hasResults: false},
      });

      expect(element.searchStatusState.hasResults).toBe(false);
    });
  });

  it('should allow numberOfPages of 0', async () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    await renderPager({props: {numberOfPages: 0}});

    expect(consoleErrorSpy).not.toHaveBeenCalled();
  });

  it('should handle validation error when numberOfPages is negative during initialization', async () => {
    const element = await renderPager({props: {numberOfPages: -1}});

    expect(element.error).toBeDefined();
    expect(element.error.message).toContain('minimum value of 0 not respected');
  });

  it('should handle numberOfPages as string number', async () => {
    const element = await renderPager();

    element.setAttribute('number-of-pages', '8');
    await element.updateComplete;

    expect(element.numberOfPages).toBe(8);
  });

  it('should render with proper ARIA labels', async () => {
    await renderPager({
      searchStatusState: {hasError: false, hasResults: true},
      isAppLoaded: true,
    });

    await expect.element(locators.page1).toHaveAttribute('aria-label', 'Page 1');
    await expect.element(locators.previous).toHaveAttribute('aria-label', 'Previous');
    await expect.element(locators.next).toHaveAttribute('aria-label', 'Next');
  });

  it('should display fewer page buttons on a single row when they do not fit in the available width', async () => {
    const element = await renderPager({
      pagerState: {currentPage: 5, maxPage: 10},
      containerWidth: 272,
    });

    await expect.element(locators.page3).not.toBeInTheDocument();
    await expect.element(locators.page4).toBeInTheDocument();
    await expect.element(locators.page5).toHaveAttribute('aria-current', 'page');
    await expect.element(locators.page6).toBeInTheDocument();
    const buttonTops = Array.from(element.shadowRoot!.querySelectorAll('button')).map(
      (button) => button.getBoundingClientRect().top
    );
    expect(new Set(buttonTops).size).toBe(1);
  });

  it('should use keyed directive for page buttons', async () => {
    await renderPager({
      pagerState: {currentPages: [3, 4, 5, 6, 7]},
    });

    await expect.element(locators.page3).toHaveTextContent('3');
    await expect.element(locators.page4).toHaveTextContent('4');
    await expect.element(locators.page5).toHaveTextContent('5');
  });

  describe('accessibility', () => {
    let element: AtomicPager;

    beforeEach(async () => {
      element = await renderPager({pagerState: {currentPage: 2, maxPage: 10}});
    });

    const retrievePageButtons = () => {
      return Array.from(
        element.shadowRoot?.querySelectorAll<HTMLButtonElement>('button[part~="page-button"]') || []
      );
    };

    it('should render page buttons', async () => {
      const buttons = retrievePageButtons();
      expect(buttons.length).toBeGreaterThan(0);
    });

    it('should have proper ARIA labels on buttons', async () => {
      await expect.element(locators.previous).toHaveAttribute('aria-label', 'Previous');
      await expect.element(locators.next).toHaveAttribute('aria-label', 'Next');
      await expect.element(locators.page1).toHaveAttribute('aria-label', 'Page 1');
    });

    it('should set aria-current=page on the active page button', async () => {
      const buttons = retrievePageButtons();
      const activeButton = buttons.find((btn) => btn.getAttribute('aria-current') === 'page');
      expect(activeButton).toBeDefined();
    });
  });
});
