import {NumberValue, Schema} from '@coveo/bueno';
import {
  buildPager,
  buildSearchStatus,
  type Pager,
  type PagerState,
  type SearchStatus,
  type SearchStatusState,
} from '@coveo/headless';
import {html, LitElement} from 'lit';
import {customElement, property, state} from 'lit/decorators.js';
import {keyed} from 'lit/directives/keyed.js';
import {when} from 'lit/directives/when.js';
import {createAppLoadedListener} from '@/src/components/common/interface/store';
import {
  renderPageButtons,
  renderPagerNextButton,
  renderPagerPageButton,
  renderPagerPreviousButton,
} from '@/src/components/common/pager/pager-buttons';
import {renderPagerNavigation} from '@/src/components/common/pager/pager-navigation';
import {PagerFitController} from '@/src/components/common/pager/pager-fit-controller';
import {getCurrentPagesRange} from '@/src/components/common/pager/pager-utils';
import {ValidatePropsController} from '@/src/components/common/validate-props-controller/validate-props-controller';
import type {Bindings} from '@/src/components/search/atomic-search-interface/interfaces';
import {bindStateToController} from '@/src/decorators/bind-state';
import {bindingGuard} from '@/src/decorators/binding-guard';
import {bindings} from '@/src/decorators/bindings';
import {errorGuard} from '@/src/decorators/error-guard';
import type {InitializableComponent} from '@/src/decorators/types';
import {withTailwindStyles} from '@/src/decorators/with-tailwind-styles';
import {InitializeBindingsMixin} from '@/src/mixins/bindings-mixin';
import {AriaLiveRegionController, FocusTargetController} from '@/src/utils/accessibility-utils';
import {buildCustomEvent} from '@/src/utils/event-utils';
import {IconSlotController} from '@/src/utils/icon-slot-utils';
import ArrowLeftIcon from '../../../images/arrow-left-rounded.svg';
import ArrowRightIcon from '../../../images/arrow-right-rounded.svg';

/**
 * The `atomic-pager` provides buttons that allow the end user to navigate through the different result pages.
 *
 * @part buttons - The list of the next/previous buttons and page-buttons.
 * @part page-buttons - The list of page buttons.
 * @part page-button - The individual page buttons.
 * @part active-page-button - The active page button.
 * @part previous-button - The previous page button.
 * @part next-button - The next page button.
 * @part previous-button-icon - The icon displayed on the "previous page" button.
 * @part next-button-icon - The icon displayed on the "next page" button.
 *
 * @slot previous-button-icon - An `<svg>` element to display on the "previous page" button. It replaces the `previous-button-icon` value.
 * @slot next-button-icon - An `<svg>` element to display on the "next page" button. It replaces the `next-button-icon` value.
 *
 * @event atomic/scrollToTop - Emitted when the user clicks any of the buttons rendered by the component.
 */
@customElement('atomic-pager')
@bindings()
@withTailwindStyles
export class AtomicPager
  extends InitializeBindingsMixin(LitElement)
  implements InitializableComponent<Bindings>
{
  private static readonly propsSchema = new Schema({
    numberOfPages: new NumberValue({min: 0}),
  });

  @state() public bindings!: Bindings;
  @state() public error?: Error;
  @state() private isAppLoaded = false;

  public pager!: Pager;
  public searchStatus!: SearchStatus;

  @bindStateToController('pager')
  @state()
  public pagerState!: PagerState;

  @bindStateToController('searchStatus')
  @state()
  public searchStatusState!: SearchStatusState;

  /**
   * The maximum number of page buttons to display in the pager.
   */
  @property({
    reflect: true,
    useDefault: true,
    attribute: 'number-of-pages',
    type: Number,
  })
  numberOfPages: number = 5;

  /**
   * The SVG icon to render on the "previous page" button.
   *
   * - Use a value that starts with `http://`, `https://`, `./`, `../`, or a single `/`, to fetch and display an icon from a given location.
   * - Use a `data:image/svg+xml` URL, to display an icon encoded in the URL. It is decoded locally, not fetched.
   * - Use a value that starts with `assets://`, to display an icon from the Atomic package.
   *
   * Any other value is ignored and logs an error. To display an inline SVG, use a `<svg slot="previous-button-icon">` child element instead.
   * When the component has a `<svg slot="previous-button-icon">` child element, that element is displayed instead of this value.
   * When neither is set, the component displays its built-in icon.
   */
  @property({
    reflect: true,
    attribute: 'previous-button-icon',
    type: String,
  })
  previousButtonIcon?: string;

  /**
   * The SVG icon to render on the "next page" button.
   *
   * - Use a value that starts with `http://`, `https://`, `./`, `../`, or a single `/`, to fetch and display an icon from a given location.
   * - Use a `data:image/svg+xml` URL, to display an icon encoded in the URL. It is decoded locally, not fetched.
   * - Use a value that starts with `assets://`, to display an icon from the Atomic package.
   *
   * Any other value is ignored and logs an error. To display an inline SVG, use a `<svg slot="next-button-icon">` child element instead.
   * When the component has a `<svg slot="next-button-icon">` child element, that element is displayed instead of this value.
   * When neither is set, the component displays its built-in icon.
   */
  @property({
    reflect: true,
    attribute: 'next-button-icon',
    type: String,
  })
  nextButtonIcon?: string;

  protected ariaMessage = new AriaLiveRegionController(this, 'atomic-pager');
  private pagerFit = new PagerFitController(this);

  private previousButtonIconSlot = new IconSlotController(this, {
    attribute: 'previous-button-icon',
    slot: 'previous-button-icon',
    builtInIcon: ArrowLeftIcon,
    getValue: () => this.previousButtonIcon,
    getLogger: () => this.bindings?.engine?.logger,
  });
  private nextButtonIconSlot = new IconSlotController(this, {
    attribute: 'next-button-icon',
    slot: 'next-button-icon',
    builtInIcon: ArrowRightIcon,
    getValue: () => this.nextButtonIcon,
    getLogger: () => this.bindings?.engine?.logger,
  });

  private previousButton!: FocusTargetController;
  private nextButton!: FocusTargetController;

  constructor() {
    super();

    new ValidatePropsController(
      this,
      () => ({
        numberOfPages: this.numberOfPages,
      }),
      AtomicPager.propsSchema
    );
  }

  public initialize() {
    this.initFocusTargets();
    this.searchStatus = buildSearchStatus(this.bindings.engine);
    this.pager = buildPager(this.bindings.engine, {
      options: {numberOfPages: this.numberOfPages},
    });
    createAppLoadedListener(this.bindings.store, (isAppLoaded) => {
      this.isAppLoaded = isAppLoaded;
    });
  }

  @bindingGuard()
  @errorGuard()
  render() {
    const pagesRange = getCurrentPagesRange(
      this.pagerState.currentPage - 1,
      this.pagerFit.getNumberOfPagesToDisplay(this.numberOfPages),
      this.pagerState.maxPage - 1
    );

    return html`${when(
      this.pagerState.maxPage > 1 && this.isAppLoaded,
      () =>
        html` ${renderPagerNavigation({
          props: {
            i18n: this.bindings.i18n,
          },
        })(html`
          ${renderPagerPreviousButton({
            props: {
              icon: this.previousButtonIconSlot.icon,
              iconSlot: 'previous-button-icon',
              disabled: !this.pagerState.hasPreviousPage,
              i18n: this.bindings.i18n,
              onClick: async () => {
                this.pager.previousPage();
                await this.focusOnFirstResultAndScrollToTop();
              },
              ref: (el) => this.previousButton.setTarget(el as HTMLElement),
            },
          })}
          ${renderPageButtons({
            props: {
              i18n: this.bindings.i18n,
            },
          })(
            html` ${pagesRange.map((pageNumber, index) =>
              keyed(
                `page-${pageNumber}-${index}`,
                renderPagerPageButton({
                  props: {
                    isSelected: pageNumber === this.pager.state.currentPage - 1,
                    ariaLabel: this.bindings.i18n.t('page-number', {
                      pageNumber: pageNumber + 1,
                    }),
                    onChecked: async () => {
                      this.pager.selectPage(pageNumber + 1);
                      await this.focusOnFirstResultAndScrollToTop();
                    },
                    page: pageNumber,
                    text: (pageNumber + 1).toLocaleString(this.bindings.i18n.language),
                  },
                })
              )
            )}`
          )}
          ${renderPagerNextButton({
            props: {
              icon: this.nextButtonIconSlot.icon,
              iconSlot: 'next-button-icon',
              disabled: !this.pagerState.hasNextPage,
              i18n: this.bindings.i18n,
              onClick: async () => {
                this.pager.nextPage();
                await this.focusOnFirstResultAndScrollToTop();
              },
              ref: (el) => this.nextButton.setTarget(el as HTMLElement),
            },
          })}
        `)}`
    )}`;
  }

  private initFocusTargets() {
    if (!this.previousButton) {
      this.previousButton = new FocusTargetController(this, this.bindings);
    }
    if (!this.nextButton) {
      this.nextButton = new FocusTargetController(this, this.bindings);
    }
  }

  private async focusOnFirstResultAndScrollToTop() {
    await this.bindings.store.state.resultList?.focusOnFirstResultAfterNextSearch();
    this.dispatchEvent(buildCustomEvent('atomic/scrollToTop'));
    this.announcePageLoaded();
  }

  private announcePageLoaded() {
    this.ariaMessage.message = this.bindings.i18n.t('pager-page-loaded', {
      page: this.pagerState.currentPage,
    });
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'atomic-pager': AtomicPager;
  }
}
