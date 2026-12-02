import {
  buildRecentQueriesList,
  type RecentQueriesList,
  type SearchBox,
} from '@coveo/headless/commerce';
import {LitElement, nothing} from 'lit';
import {customElement, property, state} from 'lit/decorators.js';
import {errorGuard} from '@/src/decorators/error-guard';
import type {SearchBoxSuggestionsComponent} from '@/src/decorators/types';
import {AriaLiveRegionController} from '@/src/utils/accessibility-utils';
import {SafeStorage, StorageItems} from '@/src/utils/local-storage-utils';
import {once} from '@/src/utils/utils';
import {SuggestionIcons} from '@/src/components/common/suggestions/suggestions-utils';
import {IconSlotController} from '@/src/utils/icon-slot-utils';
import Clock from '../../../images/clock.svg';
import {
  getPartialRecentQueryClearElement,
  getPartialRecentQueryElement,
  renderRecentQuery,
  renderRecentQueryClear,
} from '../../common/suggestions/recent-queries';
import {dispatchSearchBoxSuggestionsEvent} from '../../common/suggestions/suggestions-events';
import type {
  SearchBoxSuggestionElement,
  SearchBoxSuggestions,
  SearchBoxSuggestionsBindings,
} from '../../common/suggestions/suggestions-types';
import type {CommerceBindings} from '../atomic-commerce-interface/atomic-commerce-interface';

/**
 * The `atomic-commerce-search-box-recent-queries` component can be added as a child of an `atomic-commerce-search-box` component, allowing for the configuration of recent query suggestions.
 *
 * @slot icon - An `<svg>` element to display next to each suggestion. It replaces the `icon` value. The component copies it into each suggestion, so page CSS, `::slotted` and `slotchange` don't reach the copies: style it with its own attributes, such as `fill="currentColor"`.
 */
@customElement('atomic-commerce-search-box-recent-queries')
export class AtomicCommerceSearchBoxRecentQueries
  extends LitElement
  implements SearchBoxSuggestionsComponent<CommerceBindings>
{
  public bindings!: SearchBoxSuggestionsBindings<SearchBox, CommerceBindings>;
  private recentQueriesList!: RecentQueriesList;
  private storage!: SafeStorage;

  @state() public error?: Error;

  /**
   * The SVG icon to display.
   *
   * - Use a value that starts with `http://`, `https://`, `./`, `../`, or a single `/`, to fetch and display an icon from a given location.
   * - Use a `data:image/svg+xml` URL, to display an icon encoded in the URL. It is decoded locally, not fetched.
   * - Use a value that starts with `assets://`, to display an icon from the Atomic package.
   *
   * Any other value is ignored and logs an error. To display an inline SVG, use a `<svg slot="icon">` child element instead.
   * When the component has a `<svg slot="icon">` child element, that element is displayed instead of this value.
   * When neither is set, the component displays its built-in icon.
   */
  @property() public icon?: string;

  private iconSlot = new IconSlotController(this, {
    attribute: 'icon',
    slot: 'icon',
    builtInIcon: Clock,
    getValue: () => this.icon,
    getLogger: () => this.bindings?.engine?.logger,
    onChange: () =>
      this.suggestionIcons.refresh(this.bindings?.getSuggestionElements() ?? [], this.iconSlot.svg),
  });

  private suggestionIcons = new SuggestionIcons();

  /**
   * The maximum number of suggestions to display when the user types in the input field.
   */
  @property({type: Number, attribute: 'max-with-query', reflect: true})
  public maxWithQuery = 3;
  /**
   * The maximum number of suggestions to display initially, when the input field is empty.
   */
  @property({type: Number, attribute: 'max-without-query', reflect: true})
  public maxWithoutQuery?: number;

  private searchBoxAriaMessage = new AriaLiveRegionController(this, 'recent-search-cleared', true);

  connectedCallback() {
    super.connectedCallback();
    try {
      dispatchSearchBoxSuggestionsEvent<SearchBox, CommerceBindings>(
        (bindings) => {
          this.bindings = bindings;
          return this.initialize();
        },
        this,
        ['atomic-commerce-search-box']
      );
    } catch (error) {
      this.error = error as Error;
    }
  }

  public initialize(): SearchBoxSuggestions {
    this.iconSlot.validate();
    this.storage = new SafeStorage();
    this.recentQueriesList = buildRecentQueriesList(this.bindings.engine, {
      initialState: {queries: this.retrieveLocalStorage()},
      options: {maxLength: 1000, clearFilters: this.bindings.clearFilters},
    });

    this.recentQueriesList.subscribe(() => this.updateLocalStorage());

    return {
      position: Array.from(this.parentNode!.children).indexOf(this),
      renderItems: () => this.renderItems(),
    };
  }

  private retrieveLocalStorage() {
    return this.storage.getParsedJSON(StorageItems.RECENT_QUERIES, []);
  }

  private updateLocalStorage() {
    if (!this.recentQueriesList.state.analyticsEnabled) {
      return this.disableFeature();
    }

    return this.storage.setJSON(StorageItems.RECENT_QUERIES, this.recentQueriesList.state.queries);
  }

  private warnUser = once(() =>
    this.bindings.engine.logger.warn(
      'The recent queries feature is deactivated because analytics are disabled.'
    )
  );

  private disableFeature() {
    this.warnUser();
    this.storage.removeItem(StorageItems.RECENT_QUERIES);
  }

  private renderItems(): SearchBoxSuggestionElement[] {
    if (!this.recentQueriesList.state.analyticsEnabled) {
      return [];
    }

    const query = this.bindings.searchBoxController.state.value;
    const hasQuery = query !== '';
    const max = hasQuery ? this.maxWithQuery : this.maxWithoutQuery;
    const filteredQueries = this.recentQueriesList.state.queries
      .filter((recentQuery) => recentQuery.toLowerCase().startsWith(query.toLowerCase()))
      .slice(0, max);

    const suggestionElements: SearchBoxSuggestionElement[] = filteredQueries.map((value) =>
      this.renderItem(value)
    );
    if (suggestionElements.length) {
      suggestionElements.unshift(this.renderClear());
    }

    return suggestionElements;
  }

  private renderClear(): SearchBoxSuggestionElement {
    const partialItem = getPartialRecentQueryClearElement(this.bindings.i18n);

    return {
      ...partialItem,
      content: renderRecentQueryClear({i18n: this.bindings.i18n}),
      onSelect: () => {
        this.recentQueriesList.clear();
        this.bindings.triggerSuggestions();
        this.searchBoxAriaMessage.message = this.bindings.i18n.t('recent-search-cleared');
      },
    };
  }

  private renderItem(value: string): SearchBoxSuggestionElement {
    const query = this.bindings.searchBoxController.state.value;
    const partialItem = getPartialRecentQueryElement(value, this.bindings.i18n);
    return {
      ...partialItem,
      content: this.suggestionIcons.track(
        renderRecentQuery({
          icon: this.iconSlot.icon,
          iconSvg: this.iconSlot.svg,
          query,
          value,
        }),
        this.iconSlot.svg
      ),
      onSelect: () => {
        if (this.bindings.isStandalone) {
          this.bindings.searchBoxController.updateText(value);
          this.bindings.searchBoxController.submit();
          return;
        }

        this.recentQueriesList.executeRecentQuery(
          this.recentQueriesList.state.queries.indexOf(value)
        );
      },
    };
  }

  @errorGuard()
  render() {
    return nothing;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'atomic-commerce-search-box-recent-queries': AtomicCommerceSearchBoxRecentQueries;
  }
}
