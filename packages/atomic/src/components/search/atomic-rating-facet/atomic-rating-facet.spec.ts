import {
  buildFacetConditionsManager,
  buildNumericFacet,
  buildSearchStatus,
  buildTabManager,
  type FacetConditionsManager,
  type NumericFacet,
  type SearchStatus,
  type TabManager,
} from '@coveo/headless';
import {html, type TemplateResult} from 'lit';
import {ifDefined} from 'lit/directives/if-defined.js';
import {beforeEach, describe, expect, it, type Mock, vi} from 'vitest';
import {page} from 'vitest/browser';
import './atomic-rating-facet';
import {getClonedFacetElements} from '@/src/components/common/refine-modal/cloned-facet-elements';
import {renderInAtomicSearchInterface} from '@/vitest-utils/testing-helpers/fixtures/atomic/search/atomic-search-interface-fixture';
import {buildFakeFacetConditionsManager} from '@/vitest-utils/testing-helpers/fixtures/headless/search/facet-conditions-manager';
import {buildFakeNumericFacet} from '@/vitest-utils/testing-helpers/fixtures/headless/search/numeric-facet-controller';
import {buildFakeSearchStatus} from '@/vitest-utils/testing-helpers/fixtures/headless/search/search-status-controller';
import {buildFakeTabManager} from '@/vitest-utils/testing-helpers/fixtures/headless/search/tab-manager-controller';
import type {AtomicRatingFacet} from './atomic-rating-facet';

vi.mock('@coveo/headless', {spy: true});

describe('atomic-rating-facet', () => {
  let mockedRegisterFacet: Mock;
  let mockedNumericFacet: NumericFacet;
  let mockedSearchStatus: SearchStatus;
  let mockedTabManager: TabManager;
  let mockedFacetConditionsManager: FacetConditionsManager;

  beforeEach(() => {
    mockedRegisterFacet = vi.fn();
    mockedNumericFacet = buildFakeNumericFacet({});
    mockedSearchStatus = buildFakeSearchStatus({firstSearchExecuted: true});
    mockedTabManager = buildFakeTabManager({});
    mockedFacetConditionsManager = buildFakeFacetConditionsManager({});
  });

  const renderRatingFacet = async ({
    props = {},
    children,
    logger,
  }: {
    children?: TemplateResult;
    logger?: {warn: Mock};
    props?: Partial<{
      field: string;
      facetId: string;
      label: string;
      numberOfIntervals: number;
      maxValueInIndex: number;
      minValueInIndex: number;
      displayValuesAs: 'checkbox' | 'link';
      icon: string;
      isCollapsed: boolean;
      headingLevel: number;
      filterFacetCount: boolean;
      disableFacetCountFiltering: boolean;
      injectionDepth: number;
      tabsIncluded: string[];
      tabsExcluded: string[];
      dependsOn: Record<string, string>;
    }>;
  } = {}) => {
    vi.mocked(buildNumericFacet).mockReturnValue(mockedNumericFacet);
    vi.mocked(buildSearchStatus).mockReturnValue(mockedSearchStatus);
    vi.mocked(buildTabManager).mockReturnValue(mockedTabManager);
    vi.mocked(buildFacetConditionsManager).mockReturnValue(mockedFacetConditionsManager);

    const {element} = await renderInAtomicSearchInterface<AtomicRatingFacet>({
      template: html`<atomic-rating-facet
        field=${props.field ?? 'snrating'}
        label=${props.label ?? 'Rating'}
        facet-id=${ifDefined(props.facetId)}
        number-of-intervals=${ifDefined(props.numberOfIntervals)}
        max-value-in-index=${ifDefined(props.maxValueInIndex)}
        min-value-in-index=${ifDefined(props.minValueInIndex)}
        display-values-as=${ifDefined(props.displayValuesAs)}
        icon=${ifDefined(props.icon)}
        ?is-collapsed=${props.isCollapsed}
        heading-level=${ifDefined(props.headingLevel)}
        filter-facet-count=${props.filterFacetCount}
        ?disable-facet-count-filtering=${props.disableFacetCountFiltering}
        injection-depth=${ifDefined(props.injectionDepth)}
        .tabsIncluded=${props.tabsIncluded || []}
        .tabsExcluded=${props.tabsExcluded || []}
        .dependsOn=${props.dependsOn || {}}
        >${children}</atomic-rating-facet
      >`,
      selector: 'atomic-rating-facet',
      bindings: (bindings) => ({
        ...bindings,
        ...(logger && {
          engine: {...bindings.engine, logger} as unknown as typeof bindings.engine,
        }),
        store: {
          ...bindings.store,
          getUniqueIDFromEngine: vi.fn().mockReturnValue('123'),
          registerFacet: mockedRegisterFacet,
        },
      }),
    });

    const locators = {
      get title() {
        return page.getByText(props.label ?? 'Rating', {exact: true});
      },
      getFacetValueByPosition(valuePosition: number) {
        return page.getByRole('listitem').nth(valuePosition);
      },
      getFacetValueButtonByPosition(valuePosition: number) {
        const value = this.getFacetValueByPosition(valuePosition);
        return value.getByRole('checkbox');
      },
      getFacetValueLinkByPosition(valuePosition: number) {
        return this.getFacetValueByPosition(valuePosition);
      },
      get clearButton() {
        return page.getByLabelText(/Clear (\d+ )?filters? for the Rating facet/);
      },
      get facetValues() {
        return page.getByRole('listitem');
      },
    };

    return {element, locators};
  };

  describe('initialization', () => {
    it('should render correctly', async () => {
      const {element} = await renderRatingFacet();
      expect(element).toBeDefined();
    });

    it('should render with default properties', async () => {
      const {element} = await renderRatingFacet();
      expect(element.numberOfIntervals).toBe(5);
      expect(element.displayValuesAs).toBe('checkbox');
      expect(element.isCollapsed).toBe(false);
      expect(element.filterFacetCount).toBe(true);
      expect(element.injectionDepth).toBe(1000);
    });

    it('should call buildNumericFacet with engine and correct options', async () => {
      const {element} = await renderRatingFacet({
        props: {
          field: 'testfield',
          numberOfIntervals: 7,
          filterFacetCount: false,
          injectionDepth: 500,
        },
      });

      expect(buildNumericFacet).toHaveBeenCalledWith(element.bindings.engine, {
        options: expect.objectContaining({
          field: 'testfield',
          numberOfValues: 7,
          filterFacetCount: false,
          injectionDepth: 500,
          generateAutomaticRanges: false,
          sortCriteria: 'descending',
        }),
      });
    });

    it('should call buildNumericFacet with filterFacetCount true by default', async () => {
      const {element} = await renderRatingFacet();

      expect(buildNumericFacet).toHaveBeenCalledWith(element.bindings.engine, {
        options: expect.objectContaining({filterFacetCount: true}),
      });
    });

    it('should call buildNumericFacet with filterFacetCount false when disableFacetCountFiltering is true', async () => {
      const {element} = await renderRatingFacet({
        props: {disableFacetCountFiltering: true},
      });

      expect(buildNumericFacet).toHaveBeenCalledWith(element.bindings.engine, {
        options: expect.objectContaining({filterFacetCount: false}),
      });
    });

    it('should call buildSearchStatus with engine', async () => {
      const {element} = await renderRatingFacet();
      expect(buildSearchStatus).toHaveBeenCalledWith(element.bindings.engine);
    });

    it('should call buildTabManager with engine', async () => {
      const {element} = await renderRatingFacet();
      expect(buildTabManager).toHaveBeenCalledWith(element.bindings.engine);
    });

    it('should register facet in store', async () => {
      await renderRatingFacet();
      expect(mockedRegisterFacet).toHaveBeenCalled();
    });
  });

  describe('props validation', () => {
    // TODO V4: KIT-5197 - Remove skip
    it.skip.each<{
      prop:
        | 'displayValuesAs'
        | 'numberOfIntervals'
        | 'minValueInIndex'
        | 'headingLevel'
        | 'injectionDepth';
      invalidValue: string | number;
    }>([
      {
        prop: 'displayValuesAs',
        invalidValue: 'invalid',
      },
      {
        prop: 'numberOfIntervals',
        invalidValue: 0,
      },
      {
        prop: 'minValueInIndex',
        invalidValue: -1,
      },
      {
        prop: 'headingLevel',
        invalidValue: 7,
      },
      {
        prop: 'injectionDepth',
        invalidValue: -1,
      },
    ])('should set error when #$prop is invalid', async ({prop, invalidValue}) => {
      const element = await renderRatingFacet().then(({element}) => element);

      expect(element.error).toBeUndefined();

      // oxlint-disable-next-line @typescript-eslint/no-explicit-any -- testing invalid values
      (element as any)[prop] = invalidValue;
      await element.updateComplete;

      expect(element.error).toBeDefined();
      expect(element.error.message).toMatch(new RegExp(prop, 'i'));
    });

    it('should warn when both tabsIncluded and tabsExcluded are provided', async () => {
      const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

      await renderRatingFacet({
        props: {
          tabsIncluded: ['tab1'],
          tabsExcluded: ['tab2'],
        },
      });

      expect(consoleWarnSpy).toHaveBeenCalledWith(expect.stringContaining('tabs-included'));
      consoleWarnSpy.mockRestore();
    });

    it('should handle explicit maxValueInIndex value', async () => {
      const {element} = await renderRatingFacet({
        props: {
          numberOfIntervals: 5,
          maxValueInIndex: 10,
        },
      });

      expect(element.maxValueInIndex).toBe(10);
    });
  });

  describe('rendering', () => {
    it('should render the title', async () => {
      const {locators} = await renderRatingFacet({props: {label: 'My Rating'}});
      await expect.element(locators.title).toBeVisible();
    });

    it('should render facet values', async () => {
      const {locators} = await renderRatingFacet();
      const values = await locators.facetValues.all();
      expect(values.length).toBeGreaterThan(0);
    });

    it('should render placeholder when first search not executed', async () => {
      mockedSearchStatus = buildFakeSearchStatus({
        firstSearchExecuted: false,
      });

      const {element} = await renderRatingFacet();
      const placeholder = element.shadowRoot?.querySelector('atomic-facet-placeholder');
      expect(placeholder).toBeDefined();
      expect(getComputedStyle(element).display).not.toBe('none');
    });

    it('should render nothing when there are no values', async () => {
      mockedNumericFacet = buildFakeNumericFacet({
        state: {
          ...mockedNumericFacet.state,
          values: [],
        },
      });

      const {element} = await renderRatingFacet();
      const facetContainer = element.shadowRoot?.querySelector('[part="facet"]');
      expect(facetContainer).toBeNull();
      expect(element.matches(':state(hidden)')).toBe(true);
      expect(getComputedStyle(element).display).toBe('none');
    });

    it('should render nothing when search has error', async () => {
      mockedSearchStatus = buildFakeSearchStatus({
        hasError: true,
      });

      const {element} = await renderRatingFacet();
      const facetContainer = element.shadowRoot?.querySelector('[part="facet"]');
      expect(facetContainer).toBeNull();
    });

    it('should render nothing when facet is not enabled', async () => {
      mockedNumericFacet = buildFakeNumericFacet({
        state: {
          ...mockedNumericFacet.state,
          enabled: false,
        },
      });

      const {element} = await renderRatingFacet();
      const facetContainer = element.shadowRoot?.querySelector('[part="facet"]');
      expect(facetContainer).toBeNull();
    });
  });

  describe('display modes', () => {
    it('should render as checkboxes by default', async () => {
      const {element} = await renderRatingFacet();
      const checkbox = element.shadowRoot?.querySelector('[part~="value-checkbox"]');
      expect(checkbox).toBeDefined();
    });

    it('should render as links when displayValuesAs is "link"', async () => {
      const {element} = await renderRatingFacet({
        props: {displayValuesAs: 'link'},
      });
      const link = element.shadowRoot?.querySelector('[part~="value-link"]');
      expect(link).toBeDefined();
    });
  });

  describe('collapsed state', () => {
    it('should render values when not collapsed', async () => {
      const {element} = await renderRatingFacet({
        props: {isCollapsed: false},
      });
      const values = element.shadowRoot?.querySelector('[part="values"]');
      expect(values).toBeDefined();
    });

    it('should not render values when collapsed', async () => {
      const {element} = await renderRatingFacet({
        props: {isCollapsed: true},
      });
      const values = element.shadowRoot?.querySelector('[part="values"]');
      expect(values).toBeNull();
    });
  });

  describe('rating display', () => {
    it('should display rating icons for each value', async () => {
      const {element} = await renderRatingFacet();
      const ratingIcons = element.shadowRoot?.querySelectorAll('[part~="value-rating-icon"]');
      expect(ratingIcons!.length).toBeGreaterThan(0);
    });

    it('should use custom icon when provided', async () => {
      const customIcon = 'assets://heart';
      const {element} = await renderRatingFacet({
        props: {icon: customIcon},
      });
      expect(element.icon).toBe(customIcon);
    });

    describe('with an <svg slot="icon"> child', () => {
      const slottedIcon = html`<svg slot="icon" data-testid="custom"><circle r="1"></circle></svg>`;
      const drawnSvgs = (facet: AtomicRatingFacet) =>
        Array.from(facet.shadowRoot!.querySelectorAll('[part~="value-rating-icon"]')).map((icon) =>
          icon.querySelector(':scope > svg')
        );

      it('should draw a clone of the svg in every rating icon', async () => {
        const {element} = await renderRatingFacet({children: slottedIcon});
        const source = element.querySelector('[data-testid="custom"]');
        const svgs = drawnSvgs(element);

        expect(svgs.length).toBeGreaterThan(1);
        for (const svg of svgs) {
          expect(svg).toHaveAttribute('data-testid', 'custom');
          expect(svg).not.toBe(source);
        }
      });

      it('should draw the svg in the facet cloned for the refine modal', async () => {
        const {element} = await renderRatingFacet({children: slottedIcon});
        const modalFacets = getClonedFacetElements([element], 5, element.parentElement!);
        element.parentElement!.append(modalFacets);
        const clone = modalFacets.querySelector<AtomicRatingFacet>('atomic-rating-facet')!;
        await vi.waitUntil(() => clone.shadowRoot?.querySelector('[part~="value-rating-icon"]'));
        const svgs = drawnSvgs(clone);

        expect(svgs.length).toBeGreaterThan(1);
        for (const svg of svgs) {
          expect(svg).toHaveAttribute('data-testid', 'custom');
        }
      });
    });

    it('should keep a URL set on the icon property in the facet cloned for the refine modal', async () => {
      const customIcon = 'https://example.com/star.svg';
      const {element} = await renderRatingFacet();
      element.icon = customIcon;
      await element.updateComplete;

      const modalFacets = getClonedFacetElements([element], 5, element.parentElement!);
      element.parentElement!.append(modalFacets);
      const clone = modalFacets.querySelector<AtomicRatingFacet>('atomic-rating-facet')!;
      await vi.waitUntil(() => clone.shadowRoot?.querySelector('[part~="value-rating-icon"]'));

      expect(clone).toHaveAttribute('icon', customIcon);
      expect(clone.icon).toBe(customIcon);
      for (const icon of clone.shadowRoot!.querySelectorAll('[part~="value-rating-icon"]')) {
        expect(icon).toHaveProperty('internalIcon', customIcon);
      }
    });

    it.each([
      ['a stringified SVG', '<svg>custom</svg>'],
      ['a data URL that is not an SVG', 'data:image/png;base64,iVBORw0KGgo='],
    ])('should log an error once and draw the built-in icon when icon is %s', async (_, icon) => {
      const logger = {warn: vi.fn(), error: vi.fn()};
      const {element} = await renderRatingFacet({props: {icon}, logger});

      expect(logger.error).toHaveBeenCalledExactlyOnceWith(
        expect.stringContaining('<svg slot="icon">')
      );
      const icons = element.shadowRoot!.querySelectorAll('[part~="value-rating-icon"]');
      expect(icons.length).toBeGreaterThan(0);
      for (const ratingIcon of icons) {
        expect(ratingIcon).toHaveProperty('internalIcon', expect.stringContaining('<svg'));
        expect(ratingIcon).not.toHaveProperty('internalIcon', icon);
      }
    });

    it('should not log an error for the default icon', async () => {
      const logger = {warn: vi.fn(), error: vi.fn()};
      await renderRatingFacet({logger});

      expect(logger.error).not.toHaveBeenCalled();
    });
  });

  describe('outline', () => {
    const getIconPath = async (root: ParentNode, state: 'active' | 'inactive') => {
      const selector = `.text-rating-icon-${state} svg path`;
      await expect.poll(() => root.querySelector(selector)).not.toBeNull();
      return root.querySelector(selector)!;
    };

    it.each(['--atomic-rating-icon-outline', '--atomic-rating-icon-outline-color'])(
      'should set the stroke of the active and inactive icons to %s',
      async (variable) => {
        const {element} = await renderRatingFacet();
        element.style.setProperty(variable, 'rgb(255, 0, 0)');

        for (const state of ['active', 'inactive'] as const) {
          const path = await getIconPath(element.shadowRoot!, state);
          expect(getComputedStyle(path).stroke).toBe('rgb(255, 0, 0)');
        }
      }
    );

    it('should give --atomic-rating-icon-outline-color precedence over --atomic-rating-icon-outline', async () => {
      const {element} = await renderRatingFacet();
      element.style.setProperty('--atomic-rating-icon-outline', 'rgb(255, 0, 0)');
      element.style.setProperty('--atomic-rating-icon-outline-color', 'rgb(0, 0, 255)');

      const path = await getIconPath(element.shadowRoot!, 'active');
      expect(getComputedStyle(path).stroke).toBe('rgb(0, 0, 255)');
    });

    it('should not outline the icons when no outline variable is set', async () => {
      const {element} = await renderRatingFacet();

      const path = await getIconPath(element.shadowRoot!, 'active');
      expect(getComputedStyle(path).stroke).toBe('none');
    });
  });

  describe('icon attributes', () => {
    const getElementsWithSvgInAttributes = (root: Element) => {
      const elements = [root, ...(root.shadowRoot?.querySelectorAll('*') ?? [])];
      return elements.filter((el) =>
        el.getAttributeNames().some((name) => el.getAttribute(name)?.includes('<svg'))
      );
    };

    it('should not write any SVG to an attribute when rendered with the default icon', async () => {
      const {element} = await renderRatingFacet();
      await element.updateComplete;

      expect(
        element.shadowRoot?.querySelectorAll('[part~="value-rating-icon"]').length
      ).toBeGreaterThan(0);
      expect(getElementsWithSvgInAttributes(element)).toEqual([]);
      await expect
        .poll(() =>
          [...element.shadowRoot!.querySelectorAll('atomic-icon')].every((icon) =>
            icon.querySelector('svg')
          )
        )
        .toBe(true);
    });

    it('should not set the icon attribute on the host when the icon is not set', async () => {
      const {element} = await renderRatingFacet();

      expect(element).not.toHaveAttribute('icon');
    });

    it('should reflect a custom icon set as a property to the host attribute', async () => {
      const customIcon = 'https://example.com/star.svg';
      const {element} = await renderRatingFacet();

      element.icon = customIcon;
      await element.updateComplete;

      expect(element).toHaveAttribute('icon', customIcon);
    });
  });

  describe('interaction', () => {
    it('should call toggleSelect when clicking checkbox value', async () => {
      mockedNumericFacet = buildFakeNumericFacet({
        implementation: {
          toggleSelect: vi.fn(),
        },
      });

      const {locators} = await renderRatingFacet();
      const firstValueButton = locators.getFacetValueButtonByPosition(0);
      await firstValueButton.click();

      expect(mockedNumericFacet.toggleSelect).toHaveBeenCalled();
    });

    it('should call toggleSingleSelect when clicking link value', async () => {
      mockedNumericFacet = buildFakeNumericFacet({
        implementation: {
          toggleSingleSelect: vi.fn(),
        },
      });

      const {locators} = await renderRatingFacet({
        props: {displayValuesAs: 'link'},
      });
      const firstValueButton = locators.getFacetValueLinkByPosition(0);
      await firstValueButton.click();

      expect(mockedNumericFacet.toggleSingleSelect).toHaveBeenCalled();
    });

    it('should call deselectAll when clicking clear button', async () => {
      mockedNumericFacet = buildFakeNumericFacet({
        implementation: {
          deselectAll: vi.fn(),
        },
        state: {
          values: [
            {
              start: 4,
              end: 5,
              endInclusive: false,
              state: 'selected',
              numberOfResults: 10,
            },
          ],
        },
      });

      const {locators} = await renderRatingFacet();
      await locators.clearButton.click();

      expect(mockedNumericFacet.deselectAll).toHaveBeenCalled();
    });
  });

  describe('disconnectedCallback', () => {
    it('should stop watching dependencies when disconnected', async () => {
      mockedFacetConditionsManager = buildFakeFacetConditionsManager({});
      const stopWatchingSpy = vi.spyOn(mockedFacetConditionsManager, 'stopWatching');

      const {element} = await renderRatingFacet();
      element.remove();

      expect(stopWatchingSpy).toHaveBeenCalled();
    });
  });

  describe('accessibility', () => {
    it('should render heading with correct level', async () => {
      const {element} = await renderRatingFacet({props: {headingLevel: 3}});
      const heading = element.shadowRoot?.querySelector('h3');
      expect(heading).toBeDefined();
    });

    it('should render clear button when values are selected', async () => {
      mockedNumericFacet = buildFakeNumericFacet({
        state: {
          ...mockedNumericFacet.state,
          values: [
            {
              start: 4,
              end: 5,
              endInclusive: false,
              state: 'selected',
              numberOfResults: 10,
            },
          ],
        },
      });

      const {locators} = await renderRatingFacet();
      await expect.element(locators.clearButton).toBeInTheDocument();
    });
  });

  describe('number of intervals', () => {
    it('should respect custom numberOfIntervals', async () => {
      const {element} = await renderRatingFacet({
        props: {numberOfIntervals: 10},
      });
      expect(element.numberOfIntervals).toBe(10);
    });

    it('should default maxValueInIndex to numberOfIntervals', async () => {
      const {element} = await renderRatingFacet({
        props: {numberOfIntervals: 7},
      });
      expect(element.maxValueInIndex).toBe(7);
    });

    it('should allow custom maxValueInIndex', async () => {
      const {element} = await renderRatingFacet({
        props: {maxValueInIndex: 4},
      });
      expect(element.maxValueInIndex).toBe(4);
    });

    it('should allow custom minValueInIndex', async () => {
      const {element} = await renderRatingFacet({
        props: {minValueInIndex: 2},
      });
      expect(element.minValueInIndex).toBe(2);
    });
  });

  describe('tabs configuration', () => {
    it('should pass tabsIncluded to facet options', async () => {
      const {element} = await renderRatingFacet({
        props: {tabsIncluded: ['tab1', 'tab2']},
      });

      expect(buildNumericFacet).toHaveBeenCalledWith(element.bindings.engine, {
        options: expect.objectContaining({
          tabs: expect.objectContaining({
            included: ['tab1', 'tab2'],
          }),
        }),
      });
    });

    it('should pass tabsExcluded to facet options', async () => {
      const {element} = await renderRatingFacet({
        props: {tabsExcluded: ['tab3', 'tab4']},
      });

      expect(buildNumericFacet).toHaveBeenCalledWith(element.bindings.engine, {
        options: expect.objectContaining({
          tabs: expect.objectContaining({
            excluded: ['tab3', 'tab4'],
          }),
        }),
      });
    });
  });

  it('should build facet conditions manager when dependsOn is provided', async () => {
    const {element} = await renderRatingFacet({
      props: {dependsOn: {parentFacet: 'value'}},
    });

    expect(buildFacetConditionsManager).toHaveBeenCalledWith(
      element.bindings.engine,
      expect.objectContaining({
        facetId: expect.any(String),
        conditions: expect.any(Object),
      })
    );
  });
});
