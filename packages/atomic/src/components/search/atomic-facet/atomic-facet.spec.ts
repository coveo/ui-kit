import type {SearchEngine} from '@coveo/headless';
import {buildFakeSearchEngine} from '@/vitest-utils/testing-helpers/fixtures/headless/search/engine';
import {
  buildFacet,
  buildFacetConditionsManager,
  buildSearchStatus,
  buildTabManager,
} from '@coveo/headless';
import {html} from 'lit';
import {beforeEach, describe, expect, it, type Mock, vi} from 'vitest';
import {page, userEvent} from 'vitest/browser';
import './atomic-facet';
import {ifDefined} from 'lit/directives/if-defined.js';
import {AriaLiveRegionController} from '@/src/utils/accessibility-utils';
import {renderInAtomicSearchInterface} from '@/vitest-utils/testing-helpers/fixtures/atomic/search/atomic-search-interface-fixture';
import {buildFakeFacetConditionsManager} from '@/vitest-utils/testing-helpers/fixtures/headless/search/facet-conditions-manager';
import {buildFakeFacet} from '@/vitest-utils/testing-helpers/fixtures/headless/search/facet-controller';
import {buildFakeSearchStatus} from '@/vitest-utils/testing-helpers/fixtures/headless/search/search-status-controller';
import {buildFakeTabManager} from '@/vitest-utils/testing-helpers/fixtures/headless/search/tab-manager-controller';
import type {AtomicFacet} from './atomic-facet';

vi.mock('@coveo/headless', {spy: true});

describe('atomic-facet', () => {
  let mockedRegisterFacet: Mock;

  beforeEach(() => {
    mockedRegisterFacet = vi.fn();
    vi.mocked(buildFacet).mockReturnValue(buildFakeFacet({}));
    vi.mocked(buildSearchStatus).mockReturnValue(
      buildFakeSearchStatus({firstSearchExecuted: true})
    );
    vi.mocked(buildTabManager).mockReturnValue(buildFakeTabManager({}));
    vi.mocked(buildFacetConditionsManager).mockReturnValue(buildFakeFacetConditionsManager({}));
  });

  const setupElement = async (
    props: {
      field?: string;
      tabsIncluded?: string[];
      tabsExcluded?: string[];
      customSort?: string[];
      allowedValues?: string[];
      injectionDepth?: number;
      filterFacetCount?: boolean;
      disableFacetCountFiltering?: boolean;
      resultsMustMatch?: 'allValues' | 'atLeastOneValue';
      sortCriteria?: 'score' | 'alphanumeric' | 'occurrences';
      numberOfValues?: number;
      isCollapsed?: boolean;
      displayValuesAs?: 'checkbox' | 'link' | 'box';
      withSearch?: boolean;
      disableFacetSearch?: boolean;
      enableExclusion?: boolean;
      facetId?: string;
      headingLevel?: number;
      engine?: SearchEngine;
    } = {}
  ) => {
    const {element} = await renderInAtomicSearchInterface<AtomicFacet>({
      template: html`<atomic-facet
        field=${props.field ?? 'defaultField'}
        label="Test Field"
        facet-id=${ifDefined(props.facetId)}
        display-values-as=${ifDefined(props.displayValuesAs)}
        sort-criteria=${ifDefined(props.sortCriteria)}
        number-of-values=${ifDefined(props.numberOfValues)}
        results-must-match=${ifDefined(props.resultsMustMatch)}
        injection-depth=${ifDefined(props.injectionDepth)}
        heading-level=${ifDefined(props.headingLevel)}
        .allowedValues=${props.allowedValues || []}
        .customSort=${props.customSort || []}
        .tabsIncluded=${props.tabsIncluded || []}
        .tabsExcluded=${props.tabsExcluded || []}
        filter-facet-count=${ifDefined(props.filterFacetCount)}
        ?disable-facet-count-filtering=${props.disableFacetCountFiltering}
        is-collapsed=${ifDefined(props.isCollapsed)}
        with-search=${ifDefined(props.withSearch)}
        ?disable-facet-search=${props.disableFacetSearch}
        enable-exclusion=${ifDefined(props.enableExclusion)}
      ></atomic-facet>`,
      selector: 'atomic-facet',
      bindings: (bindings) => ({
        ...bindings,
        engine: props.engine ?? bindings.engine,
        store: {
          ...bindings.store,
          getUniqueIDFromEngine: vi.fn().mockReturnValue('123'),
          registerFacet: mockedRegisterFacet,
        },
      }),
    });
    const qs = (part: string) => element.shadowRoot?.querySelector(`[part~="${part}"]`)!;
    const qsa = (part: string, ...additionalSelector: string[]) =>
      element.shadowRoot?.querySelectorAll(`[part~="${part}"]${additionalSelector?.join('')}`)!;

    const locators = {
      get title() {
        return page.getByText('Test Field', {exact: true});
      },
      getFacetValueByPosition(valuePosition: number) {
        return page.getByTestId(`facet-value-${valuePosition}`);
      },
      getFacetValueButtonByPosition(valuePosition: number) {
        return page.getByTestId(`facet-value-button-${valuePosition}`);
      },
      getFacetValueByLabel(value: string | RegExp) {
        return page.getByText(value);
      },
      getFacetValueButtonByLabel(value: string | RegExp) {
        return page.getByRole('button', {name: value});
      },
      get componentError() {
        return page.getByText(/error/i);
      },
      placeholder: element.shadowRoot?.querySelector('atomic-facet-placeholder'),
      facet: qs('facet'),
      labelButton: qs('label-button'),
      labelButtonIcon: qs('label-button-icon'),
      clearButton: qs('clear-button'),
      clearButtonIcon: qs('clear-button-icon'),
      searchWrapper: qs('search-wrapper'),
      searchInput: qs('search-input'),
      searchIcon: qs('search-icon'),
      searchClearButton: qs('search-clear-button'),
      moreMatches: qs('more-matches'),
      noMatches: qs('no-matches'),
      matchesQuery: qs('matches-query'),
      searchHighlight: qs('search-highlight'),
      values: qsa('values'),
      valueLabel: qsa('value-label'),
      valueCount: qsa('value-count'),
      valueCheckbox: qsa('value-checkbox'),
      valueCheckboxChecked: qsa('value-checkbox-checked'),
      valueCheckboxExcluded: qsa('value-checkbox-checked', '[aria-pressed=mixed]'),
      valueCheckboxLabel: qsa('value-checkbox-label'),
      valueCheckboxIcon: qsa('value-checkbox-icon'),
      valueLink: qsa('value-link'),
      valueLinkSelected: qsa('value-link-selected'),
      valueBox: qsa('value-box'),
      valueBoxSelected: qsa('value-box-selected'),
      valueExcludeButton: qsa('value-exclude-button'),
      showMore: qs('show-more'),
      showLess: qs('show-less'),
      showMoreLessIcon: qs('show-more-less-icon'),
    };
    return {element, locators};
  };

  describe('render', () => {
    it('should render the title', async () => {
      const {locators} = await setupElement();
      const title = locators.title;
      await expect.element(title).toBeVisible();
    });

    it('should render the first facet value', async () => {
      const {locators} = await setupElement();
      await expect.element(locators.values[0]).toBeInTheDocument();
    });

    it('should render facet values when available', async () => {
      const {locators} = await setupElement();
      const valueLabel = locators.valueLabel;

      expect(valueLabel!.length).toBe(2);
      await expect.element(valueLabel[0]).toHaveTextContent('value-1');
      await expect.element(valueLabel[1]).toHaveTextContent('value-2');
    });

    it('should render every parts', async () => {
      const {locators} = await setupElement();
      await expect.element(locators.labelButton).toBeInTheDocument();
      await expect.element(locators.labelButtonIcon).toBeInTheDocument();
      await expect.element(locators.searchWrapper).toBeInTheDocument();
      await expect.element(locators.searchInput).toBeInTheDocument();
      await expect.element(locators.searchIcon).toBeInTheDocument();
      await expect.element(locators.values[0]).toBeInTheDocument();
      await expect.element(locators.valueLabel[0]).toBeInTheDocument();
      await expect.element(locators.valueCount[0]).toBeInTheDocument();
      await expect.element(locators.showMore).toBeInTheDocument();
      await expect.element(locators.showLess).toBeInTheDocument();
      await expect.element(locators.showMoreLessIcon).toBeInTheDocument();
      await expect.element(locators.valueCheckbox[0]).toBeInTheDocument();
      await expect.element(locators.valueCheckboxLabel[0]).toBeInTheDocument();
      await expect.element(locators.valueCheckboxIcon[0]).toBeInTheDocument();
      await expect.element(locators.facet).toBeInTheDocument();
    });

    it('should not render search parts when search is disabled', async () => {
      const {locators} = await setupElement({withSearch: false});
      await expect.element(locators.searchWrapper).not.toBeInTheDocument();
      await expect.element(locators.searchInput).not.toBeInTheDocument();
    });

    it('should not render search parts when disableFacetSearch is true', async () => {
      const {locators} = await setupElement({disableFacetSearch: true});
      await expect.element(locators.searchWrapper).not.toBeInTheDocument();
      await expect.element(locators.searchInput).not.toBeInTheDocument();
    });

    it('should render value exclude button when exclusion is enabled', async () => {
      const {locators} = await setupElement({
        enableExclusion: true,
      });
      await expect.element(locators.valueExcludeButton[0]).toBeInTheDocument();
    });

    it('should not render the facet when it has no value', async () => {
      vi.mocked(buildFacet).mockReturnValue(
        buildFakeFacet({
          state: {
            values: [],
          },
        })
      );

      const {element, locators} = await setupElement();

      expect(locators.facet).not.toBeInTheDocument();
      expect(element.matches(':state(hidden)')).toBe(true);
      expect(getComputedStyle(element).display).toBe('none');
    });

    describe('when a prop of a facet with no value becomes invalid', () => {
      const setupInvalidFacet = async () => {
        vi.mocked(buildFacet).mockReturnValue(buildFakeFacet({state: {values: []}}));
        const result = await setupElement();
        result.element.numberOfValues = 0;
        await result.element.updateComplete;
        return result;
      };

      it('should show the error box', async () => {
        const {element} = await setupInvalidFacet();

        expect(element.error?.message).toContain('numberOfValues');
        expect(element.matches(':state(hidden)')).toBe(false);
        expect(element.shadowRoot?.querySelector('atomic-component-error')?.checkVisibility()).toBe(
          true
        );
      });

      it('should hide the facet again once the prop is fixed', async () => {
        const {element} = await setupInvalidFacet();

        element.numberOfValues = 8;
        await element.updateComplete;

        expect(element.error).toBeUndefined();
        expect(element.matches(':state(hidden)')).toBe(true);
      });
    });

    it('should not display facet is disabled', async () => {
      vi.mocked(buildFacet).mockReturnValue(
        buildFakeFacet({
          state: {
            enabled: false,
          },
        })
      );

      const {locators} = await setupElement();

      await expect.element(locators.facet).not.toBeInTheDocument();
    });

    describe('facet value states', () => {
      it('should render 2 idle values', async () => {
        const {locators} = await setupElement();
        expect(locators.valueCheckbox.length).toBe(2);
        expect(locators.valueCheckboxChecked.length).toBe(0);
      });

      it('should render selected values correctly', async () => {
        vi.mocked(buildFacet).mockReturnValue(
          buildFakeFacet({
            state: {
              values: [
                {
                  value: 'Value 1',
                  state: 'selected',
                  numberOfResults: 10,
                },
                {
                  value: 'Value 2',
                  state: 'idle',
                  numberOfResults: 5,
                },
              ],
            },
          })
        );

        const {locators} = await setupElement();
        expect(locators.valueCheckbox.length).toBe(2);
        expect(locators.valueCheckboxChecked.length).toBe(1);
      });

      it('should render value excluded values correctly', async () => {
        vi.mocked(buildFacet).mockReturnValue(
          buildFakeFacet({
            state: {
              values: [
                {
                  value: 'Value 1',
                  state: 'excluded',
                  numberOfResults: 10,
                },
              ],
            },
          })
        );
        const {locators} = await setupElement({
          enableExclusion: true,
        });
        await expect(locators.valueCheckboxExcluded.length).toBe(1);
      });

      it('should render value counts correctly', async () => {
        vi.mocked(buildFacet).mockReturnValue(
          buildFakeFacet({
            state: {
              values: [
                {value: 'Value 1', state: 'selected', numberOfResults: 10},
                {value: 'Value 2', state: 'idle', numberOfResults: 5},
              ],
            },
          })
        );

        const {locators} = await setupElement();

        await expect.element(locators.valueCount[0]).toHaveTextContent('10');
        await expect.element(locators.valueCount[1]).toHaveTextContent('5');
      });
    });

    describe('show more / show less state', () => {
      it('should not render the show more button when canShowMoreValues is false', async () => {
        vi.mocked(buildFacet).mockReturnValue(
          buildFakeFacet({
            state: {
              canShowMoreValues: false,
            },
          })
        );
        const {locators} = await setupElement({});
        await expect.element(locators.showMore).not.toBeInTheDocument();
      });

      it('should not render the show less button when canShowLessValues is false', async () => {
        vi.mocked(buildFacet).mockReturnValue(
          buildFakeFacet({
            state: {
              canShowLessValues: false,
            },
          })
        );
        const {locators} = await setupElement();
        await expect.element(locators.showLess).not.toBeInTheDocument();
      });

      describe('when no additional facet values are available', () => {
        beforeEach(() => {
          vi.mocked(buildFacet).mockReturnValue(
            buildFakeFacet({
              state: {
                canShowMoreValues: false,
                canShowLessValues: true,
                values: Array.from({length: 12}, (_, i) => ({
                  value: `value-${i + 1}`,
                  state: 'idle' as const,
                  numberOfResults: 10 - i,
                })),
              },
            })
          );
        });

        it('should hide show more button', async () => {
          const {locators} = await setupElement();
          await expect.element(locators.showMore).not.toBeInTheDocument();
        });

        it('should display show less button', async () => {
          const {locators} = await setupElement();
          await expect.element(locators.showLess).toBeVisible();
        });
      });

      it('should display show more button and hide show less button when show less is selected', async () => {
        vi.mocked(buildFacet).mockReturnValue(
          buildFakeFacet({
            state: {
              canShowMoreValues: true,
              canShowLessValues: false,
              values: [
                {
                  value: 'value-1',
                  state: 'idle' as const,
                  numberOfResults: 10,
                },
                {
                  value: 'value-2',
                  state: 'idle' as const,
                  numberOfResults: 5,
                },
              ],
            },
          })
        );
        const {locators} = await setupElement();

        await expect.element(locators.showLess).not.toBeInTheDocument();
        await expect.element(locators.showMore).toBeVisible();
        expect(locators.valueCheckbox.length).toBe(2);
      });
    });

    describe('clear button', () => {
      it('should not render the clear button when there are no selected values', async () => {
        const {locators} = await setupElement();
        await expect.element(locators.clearButton).not.toBeInTheDocument();
        await expect.element(locators.clearButtonIcon).not.toBeInTheDocument();
      });

      it('should render the clear button when there are selected values', async () => {
        vi.mocked(buildFacet).mockReturnValue(
          buildFakeFacet({
            state: {
              values: [
                {
                  value: 'Value 1',
                  state: 'selected',
                  numberOfResults: 10,
                },
              ],
            },
          })
        );

        const {locators} = await setupElement();

        await expect.element(locators.clearButton).toBeVisible();
        await expect.element(locators.clearButton).toHaveTextContent('Clear filter');
        await expect.element(locators.clearButtonIcon).toBeVisible();
      });
    });

    describe('facet search', () => {
      it('should render facet search parts when there are search results', async () => {
        vi.mocked(buildFacet).mockReturnValue(
          buildFakeFacet({
            state: {
              facetSearch: {
                isLoading: false,
                query: 'test query',
                moreValuesAvailable: true,
                values: [
                  {
                    count: 10,
                    displayValue: 'returned test query',
                    rawValue: 'returned test query',
                  },
                ],
              },
            },
          })
        );

        const {locators} = await setupElement();

        await expect.element(locators.searchClearButton).toBeVisible();
        await expect.element(locators.matchesQuery).toHaveTextContent('test query');
        await expect.element(locators.moreMatches).toHaveTextContent('More matches for test query');
        await expect.element(locators.searchHighlight).toHaveTextContent('test query');
      });

      it('should render more matches caption when there are more values available', async () => {
        vi.mocked(buildFacet).mockReturnValue(
          buildFakeFacet({
            state: {
              facetSearch: {
                isLoading: false,
                query: 'test query',
                moreValuesAvailable: true,
                values: [
                  {
                    count: 10,
                    displayValue: 'returned test query',
                    rawValue: 'returned test query',
                  },
                ],
              },
            },
          })
        );

        await setupElement();
        await expect.element(page.getByText('More matches for test query')).toBeVisible();
      });

      it('should render proper part when there are no search results', async () => {
        vi.mocked(buildFacet).mockReturnValue(
          buildFakeFacet({
            state: {
              facetSearch: {
                isLoading: false,
                query: 'test query',
                moreValuesAvailable: false,
                values: [],
              },
            },
          })
        );

        const {locators} = await setupElement();
        await expect.element(locators.noMatches).toBeVisible();
        await expect
          .element(locators.noMatches)
          .toHaveTextContent('No matches found for test query');
      });
    });

    describe('collapsed state', () => {
      it('does not render the body when isCollapsed is true', async () => {
        const {locators} = await setupElement({isCollapsed: true});

        expect(locators.values.length).toBe(0);
        await expect.element(locators.searchInput).not.toBeInTheDocument();
        await expect.element(locators.showMore).not.toBeInTheDocument();
      });
    });

    describe('display modes', () => {
      it('should render link values when displayValuesAs is link', async () => {
        const {locators} = await setupElement({displayValuesAs: 'link'});
        await expect.element(locators.valueLink[0]).toBeInTheDocument();
      });

      it('should render box values when displayValuesAs is box', async () => {
        const {locators} = await setupElement({displayValuesAs: 'box'});
        await expect.element(locators.valueBox[0]).toBeInTheDocument();
      });

      it('should render selected link values correctly', async () => {
        vi.mocked(buildFacet).mockReturnValue(
          buildFakeFacet({
            state: {
              values: [
                {
                  value: 'Value 1',
                  state: 'selected',
                  numberOfResults: 10,
                },
              ],
            },
          })
        );

        const {locators} = await setupElement({displayValuesAs: 'link'});
        await expect.element(locators.valueLinkSelected[0]).toBeInTheDocument();
      });

      it('should render selected box values correctly', async () => {
        vi.mocked(buildFacet).mockReturnValue(
          buildFakeFacet({
            state: {
              values: [
                {
                  value: 'Value 1',
                  state: 'selected',
                  numberOfResults: 10,
                },
              ],
            },
          })
        );

        const {locators} = await setupElement({displayValuesAs: 'box'});
        await expect.element(locators.valueBoxSelected[0]).toBeInTheDocument();
      });
    });
  });

  describe('user interactions', () => {
    it('should call facet.deselectAll when the clear button is clicked', async () => {
      const deselectAll = vi.fn();
      vi.mocked(buildFacet).mockReturnValue(
        buildFakeFacet({
          implementation: {
            deselectAll,
          },
          state: {
            values: [
              {
                value: 'Value 1',
                state: 'selected',
                numberOfResults: 10,
              },
            ],
          },
        })
      );

      const {locators} = await setupElement();

      await userEvent.click(locators.clearButton);
      expect(deselectAll).toHaveBeenCalledOnce();
    });

    it('should call facet.showMoreValues when the show more button is clicked', async () => {
      const showMoreValues = vi.fn();
      vi.mocked(buildFacet).mockReturnValue(
        buildFakeFacet({
          implementation: {
            showMoreValues,
          },
          state: {canShowMoreValues: true},
        })
      );
      const {locators} = await setupElement();
      await userEvent.click(locators.showMore);

      expect(showMoreValues).toHaveBeenCalled();
    });

    it('should focus the first newly added value when show more reorders values', async () => {
      const showMoreValues = vi.fn();
      const facet = buildFakeFacet({
        implementation: {showMoreValues},
        state: {
          canShowMoreValues: true,
          values: [
            {value: 'April', state: 'idle', numberOfResults: 10},
            {value: 'August', state: 'idle', numberOfResults: 5},
          ],
        },
      });
      showMoreValues.mockImplementation(() => {
        Object.assign(facet.state, {
          values: [
            {value: 'April', state: 'idle', numberOfResults: 10},
            {value: 'December', state: 'idle', numberOfResults: 8},
            {value: 'August', state: 'idle', numberOfResults: 5},
          ],
        });
      });
      vi.mocked(buildFacet).mockReturnValue(facet);
      const {element, locators} = await setupElement();
      vi.mocked(element.bindings.store.getUniqueIDFromEngine)
        .mockReturnValueOnce('before-show-more')
        .mockReturnValue('after-show-more');

      await userEvent.click(locators.showMore);
      element.requestUpdate();
      await element.updateComplete;

      await vi.waitFor(() => {
        expect(element.shadowRoot?.activeElement?.getAttribute('aria-label')).toContain('December');
      });
    });

    it('should call facet.showLessValues when the show less button is clicked', async () => {
      const showLessValues = vi.fn();
      vi.mocked(buildFacet).mockReturnValue(
        buildFakeFacet({
          implementation: {
            showLessValues,
          },
          state: {
            canShowLessValues: true,
          },
        })
      );
      const {locators} = await setupElement();
      await userEvent.click(locators.showLess);

      expect(showLessValues).toHaveBeenCalled();
    });

    it('should call facet.toggleSelect when a value is clicked', async () => {
      const toggleSelect = vi.fn();
      vi.mocked(buildFacet).mockReturnValue(
        buildFakeFacet({
          implementation: {
            toggleSelect,
          },
        })
      );
      const {locators} = await setupElement();

      await userEvent.click(locators.valueLabel[0]);
      expect(toggleSelect).toHaveBeenCalledWith(
        expect.objectContaining({
          value: 'value-1',
        })
      );
    });

    it('should call facet.toggleExclude when exclude button is clicked', async () => {
      const toggleExclude = vi.fn();
      vi.mocked(buildFacet).mockReturnValue(
        buildFakeFacet({
          implementation: {
            toggleExclude,
          },
        })
      );

      const {locators} = await setupElement({
        enableExclusion: true,
      });

      await userEvent.click(locators.valueExcludeButton[0]);
      expect(toggleExclude).toHaveBeenCalledWith(
        expect.objectContaining({
          value: 'value-1',
        })
      );
    });

    it('should call facetSearch.showMoreResults when more matches button is clicked', async () => {
      const showMoreResults = vi.fn();
      vi.mocked(buildFacet).mockReturnValue(
        buildFakeFacet({
          implementation: {
            // @ts-expect-error: ignoring other methods
            facetSearch: {
              showMoreResults,
              updateCaptions: vi.fn(),
            },
          },
          state: {
            facetSearch: {
              moreValuesAvailable: true,
              isLoading: false,
              query: 'ele',
              values: [
                {
                  displayValue: 'sd',
                  rawValue: 'sd',
                  count: 1,
                },
              ],
            },
          },
        })
      );

      const {locators} = await setupElement();
      await userEvent.click(locators.moreMatches);

      expect(showMoreResults).toHaveBeenCalled();
    });

    it('should call facet.facetSearch.clear when search clear button is clicked', async () => {
      const clear = vi.fn();
      vi.mocked(buildFacet).mockReturnValue(
        buildFakeFacet({
          implementation: {
            // @ts-expect-error: ignoring other methods
            facetSearch: {
              clear,
            },
          },
          state: {
            facetSearch: {
              isLoading: false,
              query: 'test query',
              moreValuesAvailable: false,
              values: [],
            },
          },
        })
      );

      const {locators} = await setupElement();
      await userEvent.click(locators.searchClearButton);

      expect(clear).toHaveBeenCalledOnce();
    });

    it('should call facet.facetSearch.updateText and search when a search query is entered', async () => {
      const search = vi.fn();
      const updateText = vi.fn();
      vi.mocked(buildFacet).mockReturnValue(
        buildFakeFacet({
          implementation: {
            // @ts-expect-error: ignoring other methods
            facetSearch: {
              updateText,
              search,
              updateCaptions: vi.fn(),
            },
          },
        })
      );

      const {locators} = await setupElement();
      await userEvent.type(locators.searchInput, 'test query');

      expect(updateText).toHaveBeenCalledWith('test query');
      expect(search).toHaveBeenCalled();
    });
  });

  describe('error handling', () => {
    it('should display an error message when facet encounters an error', async () => {
      const {element, locators} = await setupElement();
      element.error = new Error('An error occurred');
      element.requestUpdate();
      await expect.element(locators.componentError).toBeVisible();
    });
  });

  describe('placeholder state', () => {
    it('should render placeholder when first search has not been executed', async () => {
      vi.mocked(buildSearchStatus).mockReturnValue(
        buildFakeSearchStatus({
          hasResults: true,
          firstSearchExecuted: false,
          hasError: false,
          isLoading: false,
        })
      );
      const {element, locators} = await setupElement();
      await expect(locators.placeholder).toBeInTheDocument();
      expect(getComputedStyle(element).display).not.toBe('none');
    });

    it('should not render placeholder when first search has been executed', async () => {
      vi.mocked(buildSearchStatus).mockReturnValue(
        buildFakeSearchStatus({
          hasResults: true,
          firstSearchExecuted: true,
          hasError: false,
          isLoading: false,
        })
      );
      const {locators} = await setupElement();
      await expect(locators.placeholder).not.toBeInTheDocument();
    });
  });

  describe('#initialize', () => {
    const mockedEngine = expect.objectContaining({
      subscribe: expect.any(Function),
    });

    it('should call #buildSearchStatus with engine', async () => {
      await setupElement();
      expect(buildSearchStatus).toHaveBeenCalledWith(mockedEngine);
    });

    it('should call #buildTabManager with engine', async () => {
      await setupElement();
      expect(buildTabManager).toHaveBeenCalledWith(mockedEngine);
    });

    it('should call #buildFacetConditionsManager with engine and options', async () => {
      await setupElement();
      expect(buildFacetConditionsManager).toHaveBeenCalledWith(mockedEngine, {
        conditions: [],
        facetId: 'some-facet-id',
      });
    });

    it('should pass facetId to buildFacet options', async () => {
      await setupElement({facetId: 'customId'});

      expect(buildFacet).toHaveBeenCalledWith(
        mockedEngine,
        expect.objectContaining({
          options: expect.objectContaining({
            facetId: 'customId',
          }),
        })
      );
    });

    it('should pass numberOfValues to buildFacet options', async () => {
      await setupElement({numberOfValues: 12});

      expect(buildFacet).toHaveBeenCalledWith(
        mockedEngine,
        expect.objectContaining({
          options: expect.objectContaining({
            numberOfValues: 12,
            facetSearch: {
              numberOfValues: 12,
            },
          }),
        })
      );
    });

    it('should pass sortCriteria to buildFacet options', async () => {
      await setupElement({sortCriteria: 'alphanumeric'});

      expect(buildFacet).toHaveBeenCalledWith(
        mockedEngine,
        expect.objectContaining({
          options: expect.objectContaining({
            sortCriteria: 'alphanumeric',
          }),
        })
      );
    });

    it('should pass resultsMustMatch to buildFacet options', async () => {
      await setupElement({resultsMustMatch: 'allValues'});

      expect(buildFacet).toHaveBeenCalledWith(
        mockedEngine,
        expect.objectContaining({
          options: expect.objectContaining({
            resultsMustMatch: 'allValues',
          }),
        })
      );
    });

    it('should pass filterFacetCount to buildFacet options', async () => {
      await setupElement({filterFacetCount: false});

      expect(buildFacet).toHaveBeenCalledWith(
        mockedEngine,
        expect.objectContaining({
          options: expect.objectContaining({
            filterFacetCount: false,
          }),
        })
      );
    });

    it('should pass filterFacetCount as false to buildFacet options when disableFacetCountFiltering is true', async () => {
      await setupElement({disableFacetCountFiltering: true});

      expect(buildFacet).toHaveBeenCalledWith(
        mockedEngine,
        expect.objectContaining({
          options: expect.objectContaining({
            filterFacetCount: false,
          }),
        })
      );
    });

    it('should pass filterFacetCount as true to buildFacet options by default', async () => {
      await setupElement();

      expect(buildFacet).toHaveBeenCalledWith(
        mockedEngine,
        expect.objectContaining({
          options: expect.objectContaining({
            filterFacetCount: true,
          }),
        })
      );
    });

    it('should pass injectionDepth to buildFacet options', async () => {
      await setupElement({injectionDepth: 500});

      expect(buildFacet).toHaveBeenCalledWith(
        mockedEngine,
        expect.objectContaining({
          options: expect.objectContaining({
            injectionDepth: 500,
          }),
        })
      );
    });

    it('should pass allowedValues to buildFacet options', async () => {
      await setupElement({
        injectionDepth: 500,
        allowedValues: ['value1', 'value2'],
      });

      expect(buildFacet).toHaveBeenCalledWith(
        mockedEngine,
        expect.objectContaining({
          options: expect.objectContaining({
            allowedValues: ['value1', 'value2'],
          }),
        })
      );
    });

    it('should pass customSort to buildFacet options', async () => {
      await setupElement({customSort: ['sortValue1', 'sortValue2']});

      expect(buildFacet).toHaveBeenCalledWith(
        mockedEngine,
        expect.objectContaining({
          options: expect.objectContaining({
            customSort: ['sortValue1', 'sortValue2'],
          }),
        })
      );
    });

    it('should pass tabsIncluded to buildFacet options', async () => {
      await setupElement({tabsIncluded: ['tab1', 'tab2']});

      expect(buildFacet).toHaveBeenCalledWith(
        mockedEngine,
        expect.objectContaining({
          options: expect.objectContaining({
            tabs: expect.objectContaining({
              included: ['tab1', 'tab2'],
            }),
          }),
        })
      );
    });

    it('should pass tabsExcluded to buildFacet options', async () => {
      await setupElement({tabsExcluded: ['excludedTab1', 'excludedTab2']});

      expect(buildFacet).toHaveBeenCalledWith(
        mockedEngine,
        expect.objectContaining({
          options: expect.objectContaining({
            tabs: expect.objectContaining({
              excluded: ['excludedTab1', 'excludedTab2'],
            }),
          }),
        })
      );
    });

    it('should pass field to buildFacet options', async () => {
      await setupElement({field: 'customField'});
      expect(buildFacet).toHaveBeenCalledWith(
        mockedEngine,
        expect.objectContaining({
          options: expect.objectContaining({
            field: 'customField',
          }),
        })
      );
    });
  });

  describe('data validation', () => {
    it('should warn when tabsIncluded and tabsExcluded are both set', async () => {
      const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      await setupElement({
        tabsIncluded: ['tab1'],
        tabsExcluded: ['tab2'],
      });
      expect(consoleWarnSpy).toHaveBeenCalledWith(
        'Values for both "tabs-included" and "tabs-excluded" have been provided. This is could lead to unexpected behaviors.'
      );
      consoleWarnSpy.mockRestore();
    });

    it('should warn when exclusions are enabled on other display values than checkbox', async () => {
      const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      await setupElement({
        displayValuesAs: 'link',
        enableExclusion: true,
      });
      expect(consoleWarnSpy).toHaveBeenCalledWith(
        'The "enableExclusion" property is only available when "displayValuesAs" is set to "checkbox".'
      );
      consoleWarnSpy.mockRestore();
    });

    it('should register the facet', async () => {
      const {element} = await setupElement({facetId: 'some-facet-id'});
      expect(mockedRegisterFacet).toHaveBeenCalledWith(
        'facets',
        expect.objectContaining({
          facetId: 'some-facet-id',
          element,
        })
      );
    });

    describe('#numberOfValues', () => {
      it('should not set error when numberOfValues is valid', async () => {
        const {element} = await setupElement({numberOfValues: 10});
        expect(element.error).toBeUndefined();
      });

      it('should set error when numberOfValues is less than 1', async () => {
        const {element} = await setupElement({numberOfValues: 0});
        expect(element.error).toBeInstanceOf(Error);
      });

      it('should set error when numberOfValues is negative', async () => {
        const {element} = await setupElement({numberOfValues: -1});
        expect(element.error).toBeInstanceOf(Error);
      });
    });

    describe('#headingLevel', () => {
      it('should not set error when headingLevel is valid', async () => {
        const {element} = await setupElement({headingLevel: 3});
        expect(element.error).toBeUndefined();
      });

      it('should set error when headingLevel is greater than 6', async () => {
        const {element} = await setupElement({headingLevel: 7});
        expect(element.error).toBeInstanceOf(Error);
      });

      it('should set error when headingLevel is negative', async () => {
        const {element} = await setupElement({headingLevel: -1});
        expect(element.error).toBeInstanceOf(Error);
      });
    });

    describe('#injectionDepth', () => {
      it('should not set error when injectionDepth is valid', async () => {
        const {element} = await setupElement({injectionDepth: 500});
        expect(element.error).toBeUndefined();
      });

      it('should not set error when injectionDepth is 0', async () => {
        const {element} = await setupElement({injectionDepth: 0});
        expect(element.error).toBeUndefined();
      });

      it('should set error when injectionDepth is negative', async () => {
        const {element} = await setupElement({injectionDepth: -1});
        expect(element.error).toBeInstanceOf(Error);
      });
    });

    describe('#sortCriteria', () => {
      it('should not set error when sortCriteria is valid', async () => {
        const {element} = await setupElement({sortCriteria: 'alphanumeric'});
        expect(element.error).toBeUndefined();
      });

      it('should set error when sortCriteria is invalid', async () => {
        const {element} = await setupElement({
          // @ts-expect-error: testing invalid value
          sortCriteria: 'invalid',
        });
        expect(element.error).toBeInstanceOf(Error);
      });
    });

    describe('#resultsMustMatch', () => {
      it('should not set error when resultsMustMatch is valid', async () => {
        const {element} = await setupElement({resultsMustMatch: 'allValues'});
        expect(element.error).toBeUndefined();
      });

      it('should set error when resultsMustMatch is invalid', async () => {
        const {element} = await setupElement({
          // @ts-expect-error: testing invalid value
          resultsMustMatch: 'invalid',
        });
        expect(element.error).toBeInstanceOf(Error);
      });
    });

    describe('#displayValuesAs', () => {
      it('should not set error when displayValuesAs is valid', async () => {
        const {element} = await setupElement({displayValuesAs: 'link'});
        expect(element.error).toBeUndefined();
      });

      it('should set error when displayValuesAs is invalid', async () => {
        const {element} = await setupElement({
          // @ts-expect-error: testing invalid value
          displayValuesAs: 'invalid',
        });
        expect(element.error).toBeInstanceOf(Error);
      });
    });

    describe('#allowedValues', () => {
      it('should not set error when allowedValues has 25 or fewer items', async () => {
        const {element} = await setupElement({
          allowedValues: Array.from({length: 25}, (_, i) => `value${i}`),
        });
        expect(element.error).toBeUndefined();
      });

      it('should set error when allowedValues has more than 25 items', async () => {
        const {element} = await setupElement({
          allowedValues: Array.from({length: 26}, (_, i) => `value${i}`),
        });
        expect(element.error).toBeInstanceOf(Error);
      });
    });

    describe('#customSort', () => {
      it('should not set error when customSort has 25 or fewer items', async () => {
        const {element} = await setupElement({
          customSort: Array.from({length: 25}, (_, i) => `value${i}`),
        });
        expect(element.error).toBeUndefined();
      });

      it('should set error when customSort has more than 25 items', async () => {
        const {element} = await setupElement({
          customSort: Array.from({length: 26}, (_, i) => `value${i}`),
        });
        expect(element.error).toBeInstanceOf(Error);
      });
    });
  });

  describe('accessibility', () => {
    it('should announce facet search values to screen readers when there are search results', async () => {
      const listeners: (() => void)[] = [];
      const facet = buildFakeFacet({
        implementation: {
          // @ts-expect-error: ignoring other methods
          facetSearch: {
            select: vi.fn(),
          },
          subscribe: vi.fn((listener: () => void) => {
            listeners.push(listener);
            listener();
            return vi.fn();
          }),
        },
        state: {
          facetSearch: {
            moreValuesAvailable: false,
            isLoading: true,
            query: 'ele',
            values: [],
          },
        },
      });
      vi.mocked(buildFacet).mockReturnValue(facet);

      const setMessageSpy = vi.spyOn(AriaLiveRegionController.prototype, 'message', 'set');
      await setupElement();
      facet.state.facetSearch = {
        moreValuesAvailable: true,
        isLoading: false,
        query: 'ele',
        values: [
          {
            displayValue: 'sd',
            rawValue: 'sd',
            count: 1,
          },
        ],
      };
      listeners.forEach((listener) => listener());

      expect(setMessageSpy).toHaveBeenCalledWith('1 value found in the Test Field facet');
    });
  });

  describe('#disconnectedCallback', () => {
    it('should stop watching facetConditionsManager', async () => {
      const stopWatching = vi.fn();
      vi.mocked(buildFacetConditionsManager).mockReturnValue(
        buildFakeFacetConditionsManager({
          stopWatching,
        })
      );
      const {element} = await setupElement();
      await element.remove();
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(stopWatching).toHaveBeenCalled();
    });
  });

  describe('deprecation warnings', () => {
    const deprecationWarnings = (engine: SearchEngine) =>
      vi
        .mocked(engine.logger.warn)
        .mock.calls.filter(([message]) => String(message).startsWith('[Deprecated]'));

    it('should log one deprecation warning when with-search is set to "false"', async () => {
      const engine = buildFakeSearchEngine();
      await setupElement({withSearch: false, engine});

      expect(deprecationWarnings(engine)).toEqual([
        [
          expect.stringContaining(
            '[Deprecated] The `with-search` property of `atomic-facet` is deprecated'
          ),
        ],
      ]);
    });

    it('should log one deprecation warning when #withSearch is set to false as a property', async () => {
      const engine = buildFakeSearchEngine();
      const {element} = await setupElement({engine});

      element.withSearch = false;
      await element.updateComplete;

      expect(deprecationWarnings(engine)).toHaveLength(1);
    });

    it('should not log a deprecation warning when the attributes keep their default values, as on a cloned facet', async () => {
      const engine = buildFakeSearchEngine();
      await setupElement({withSearch: true, filterFacetCount: true, engine});

      expect(deprecationWarnings(engine)).toEqual([]);
    });

    it('should not log a console warning when filter-facet-count is set to "false"', async () => {
      const consoleWarn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      await setupElement({filterFacetCount: false, engine: buildFakeSearchEngine()});

      expect(consoleWarn).not.toHaveBeenCalledWith(expect.stringContaining('boolean attribute'));
    });
  });
});
