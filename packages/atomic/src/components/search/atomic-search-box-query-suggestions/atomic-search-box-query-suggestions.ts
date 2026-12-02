import {
  loadQuerySuggestActions,
  type SearchBox,
  type SearchEngine,
  type Suggestion,
} from '@coveo/headless';
import {LitElement, nothing} from 'lit';
import {customElement, property, state} from 'lit/decorators.js';
import {
  getPartialSearchBoxSuggestionElement,
  renderQuerySuggestion,
} from '@/src/components/common/suggestions/query-suggestions';
import {dispatchSearchBoxSuggestionsEvent} from '@/src/components/common/suggestions/suggestions-events';
import type {
  SearchBoxSuggestionElement,
  SearchBoxSuggestions,
  SearchBoxSuggestionsBindings,
} from '@/src/components/common/suggestions/suggestions-types';
import type {Bindings} from '@/src/components/search/atomic-search-interface/interfaces';
import {errorGuard} from '@/src/decorators/error-guard';
import type {SearchBoxSuggestionsComponent} from '@/src/decorators/types';
import {SuggestionIcons} from '@/src/components/common/suggestions/suggestions-utils';
import {IconSlotController} from '@/src/utils/icon-slot-utils';
import SearchIcon from '../../../images/search.svg';

/**
 * The `atomic-search-box-query-suggestions` component can be added as a child of an `atomic-search-box` component, allowing for the configuration of query suggestion behavior.
 *
 * @slot icon - An `<svg>` element to display next to each suggestion. It replaces the `icon` value. The component copies it into each suggestion, so page CSS, `::slotted` and `slotchange` don't reach the copies: style it with its own attributes, such as `fill="currentColor"`.
 */
@customElement('atomic-search-box-query-suggestions')
export class AtomicSearchBoxQuerySuggestions
  extends LitElement
  implements SearchBoxSuggestionsComponent<Bindings>
{
  public bindings!: SearchBoxSuggestionsBindings<SearchBox, Bindings>;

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
  @property() icon?: string;

  private iconSlot = new IconSlotController(this, {
    attribute: 'icon',
    slot: 'icon',
    builtInIcon: SearchIcon,
    getValue: () => this.icon,
    getLogger: () => this.bindings?.engine?.logger,
    onChange: () =>
      this.suggestionIcons.refresh(this.bindings?.getSuggestionElements() ?? [], this.iconSlot.svg),
  });

  private suggestionIcons = new SuggestionIcons();

  /**
   * The maximum number of suggestions that will be displayed if the user has typed something into the input field.
   */
  @property({type: Number, attribute: 'max-with-query', reflect: true})
  public maxWithQuery?: number;

  /**
   * The maximum number of suggestions that will be displayed initially when the input field is empty.
   */
  @property({type: Number, attribute: 'max-without-query', reflect: true})
  public maxWithoutQuery?: number;

  connectedCallback() {
    try {
      super.connectedCallback();
    } catch (error) {
      this.error = error as Error;
      return;
    }
    try {
      dispatchSearchBoxSuggestionsEvent<SearchBox, Bindings>(
        (bindings) => {
          this.bindings = bindings;
          return this.initialize();
        },
        this,
        ['atomic-search-box']
      );
    } catch (error) {
      this.error = error as Error;
    }
  }

  public initialize(): SearchBoxSuggestions {
    this.iconSlot.validate();
    const engine = this.bindings.engine as SearchEngine<{
      querySet: string;
      querySuggest: string;
    }>;
    const {registerQuerySuggest, fetchQuerySuggestions} = loadQuerySuggestActions(engine);

    const numberOfQueries = this.bindings.numberOfQueries;
    const maxWithQuery = this.maxWithQuery;

    if (maxWithQuery !== undefined && numberOfQueries < maxWithQuery) {
      const logger = this.bindings.engine.logger;
      logger.warn(
        `Query suggestions config mismatch: number-of-queries (${numberOfQueries}) < max-with-query (${maxWithQuery}). Update one to match the other.`
      );
    }

    engine.dispatch(
      registerQuerySuggest({
        id: this.bindings.id,
        count: this.bindings.numberOfQueries,
      })
    );

    return {
      position: Array.from(this.parentNode!.children).indexOf(this),
      onInput: () =>
        engine.dispatch(
          fetchQuerySuggestions({
            id: this.bindings.id,
          })
        ),
      renderItems: () => this.renderItems(),
    };
  }

  private renderItems(): SearchBoxSuggestionElement[] {
    const hasQuery = this.bindings.searchBoxController.state.value !== '';
    const max = hasQuery ? this.maxWithQuery : this.maxWithoutQuery;
    return this.bindings.searchBoxController.state.suggestions
      .slice(0, max)
      .map((suggestion: Suggestion) => this.renderItem(suggestion));
  }

  private renderItem(suggestion: Suggestion) {
    const partialItem = getPartialSearchBoxSuggestionElement(suggestion, this.bindings.i18n);

    const icon = this.iconSlot.icon;
    const hasQuery = this.bindings.searchBoxController.state.value !== '';
    const hasMultipleKindOfSuggestions = this.bindings.getSuggestions().length > 1;

    return {
      ...partialItem,
      content: this.suggestionIcons.track(
        renderQuerySuggestion({
          icon,
          iconSvg: this.iconSlot.svg,
          hasQuery,
          suggestion,
          hasMultipleKindOfSuggestions,
        }),
        this.iconSlot.svg
      ),
      onSelect: () => {
        this.bindings.searchBoxController.selectSuggestion(suggestion.rawValue);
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
    'atomic-search-box-query-suggestions': AtomicSearchBoxQuerySuggestions;
  }
}
