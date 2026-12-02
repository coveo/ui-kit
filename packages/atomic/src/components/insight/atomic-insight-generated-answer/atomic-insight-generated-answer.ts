import {NumberValue, Schema} from '@coveo/bueno';
import {
  buildGeneratedAnswer as buildInsightGeneratedAnswer,
  buildInteractiveCitation as buildInsightInteractiveCitation,
  buildSearchStatus as buildInsightSearchStatus,
  type GeneratedAnswer as InsightGeneratedAnswer,
  type GeneratedAnswerState as InsightGeneratedAnswerState,
  type SearchStatus as InsightSearchStatus,
  type SearchStatusState as InsightSearchStatusState,
} from '@coveo/headless/insight';
import {html, LitElement, nothing, type PropertyValueMap} from 'lit';
import {customElement, property, state} from 'lit/decorators.js';
import {when} from 'lit/directives/when.js';
import {GeneratedAnswerController} from '@/src/components/common/generated-answer/generated-answer-controller';
import {renderAnswerContent} from '@/src/components/common/generated-answer/render-answer-content';
import {renderCardHeader} from '@/src/components/common/generated-answer/render-card-header';
import {renderCitations} from '@/src/components/common/generated-answer/render-citations';
import {renderCustomNoAnswerMessage} from '@/src/components/common/generated-answer/render-custom-no-answer-message';
import {
  DISCLAIMER_ID,
  renderDisclaimer,
} from '@/src/components/common/generated-answer/render-disclaimer';
import {renderFeedbackAndCopyButtons} from '@/src/components/common/generated-answer/render-feedback-and-copy-buttons';
import {ValidatePropsController} from '@/src/components/common/validate-props-controller/validate-props-controller';
import type {InsightBindings} from '@/src/components/insight/atomic-insight-interface/atomic-insight-interface';
import {booleanConverter} from '@/src/converters/boolean-converter';
import {createLegacyArrayStringConverter} from '@/src/converters/legacy-array-string-converter';
import {
  DeprecatedPropertyWarnings,
  warnOnCommaSeparatedFieldList,
} from '@/src/utils/deprecation-utils';
import {bindStateToController} from '@/src/decorators/bind-state';
import {bindingGuard} from '@/src/decorators/binding-guard';
import {bindings} from '@/src/decorators/bindings';
import {errorGuard} from '@/src/decorators/error-guard';
import type {InitializableComponent} from '@/src/decorators/types';
import {withTailwindStyles} from '@/src/decorators/with-tailwind-styles';
import {AriaLiveRegionController} from '@/src/utils/accessibility-utils';
import {debounce} from '@/src/utils/debounce-utils';
import {getNamedSlotContent} from '@/src/utils/slot-utils';
import atomicInsightGeneratedAnswerStyles from './atomic-insight-generated-answer.tw.css.js';

/**
 * The `atomic-insight-generated-answer` component uses Coveo Machine Learning (Coveo ML) models to automatically generate an answer to a query executed by the user.
 *
 * @slot no-answer-message - Lets you pass a custom sorry message when no answer is generated.
 *
 * @part container - The container displaying the generated answer.
 * @part header-label - The header of the generated answer container.
 * @part feedback-button - The "like" and "dislike" buttons.
 * @part toggle - The switch to toggle the visibility of the generated answer.
 * @part copy-button - The "Copy answer" button.
 * @part retry-container - The container for the "retry" section.
 * @part generated-text - The text of the generated answer.
 * @part citations-label - The header of the citations list.
 *
 * @part answer-code-block - The generated answer multi-line code blocks.
 * @part answer-emphasis - The generated answer emphasized text elements.
 * @part answer-inline-code - The generated answer inline code elements.
 * @part answer-heading-1 - The generated answer level 1 heading elements.
 * @part answer-heading-2 - The generated answer level 2 heading elements.
 * @part answer-heading-3 - The generated answer level 3 heading elements.
 * @part answer-heading-4 - The generated answer level 4 heading elements.
 * @part answer-heading-5 - The generated answer level 5 heading elements.
 * @part answer-heading-6 - The generated answer level 6 heading elements.
 * @part answer-list-item - The generated answer list item elements for both ordered and unordered lists.
 * @part answer-ordered-list - The generated answer ordered list elements.
 * @part answer-paragraph - The generated answer paragraph elements.
 * @part answer-quote-block - The generated answer quote block elements.
 * @part answer-unordered-list - The generated answer unordered list elements.
 * @part answer-strong - The generated answer strong text elements.
 * @part answer-table - The generated answer table elements.
 * @part answer-table-container - The generated answer table container elements.
 * @part answer-table-content - The generated answer table content cell elements.
 * @part answer-table-header - The generated answer table header cell elements.
 *
 * @part citation - The link that allows the user to navigate to the item.
 * @part citation-popover - The pop-up that shows an item preview when the user hovers over the citation.
 */
@customElement('atomic-insight-generated-answer')
@bindings()
@withTailwindStyles
export class AtomicInsightGeneratedAnswer
  extends LitElement
  implements InitializableComponent<InsightBindings>
{
  static styles = [atomicInsightGeneratedAnswerStyles];
  private static readonly propsSchema = new Schema({
    maxCollapsedHeight: new NumberValue({
      min: 9,
      max: 32,
      required: false,
    }),
  });

  // TODO V4 (KIT-5306): Remove converter and use arrayConverter directly.
  private static readonly fieldsToIncludeInCitationsConverter = createLegacyArrayStringConverter();

  private readonly DEFAULT_COLLAPSED_HEIGHT = 16;
  private readonly MAX_COLLAPSED_HEIGHT = 32;
  private readonly MIN_COLLAPSED_HEIGHT = 9;
  private readonly REQUIRED_FIELDS_TO_INCLUDE_IN_CITATIONS = ['filetype'];

  private resizeObserver?: ResizeObserver;
  private fullAnswerHeight?: number;
  private controller!: GeneratedAnswerController;
  private deprecatedPropertyWarnings = new DeprecatedPropertyWarnings(this, [
    {
      property: 'withToggle',
      attribute: 'with-toggle',
      defaultValue: false,
      instruction:
        'The generated answer is always shown in v4. Remove this attribute. To save space, set `collapsible` instead.',
    },
  ]);

  /**
   * Whether to render a toggle button that lets the user hide or show the answer.
   * @deprecated The generated answer is always shown in v4. Remove this attribute. To save space, set `collapsible` instead.
   */
  @property({
    type: Boolean,
    attribute: 'with-toggle',
    converter: booleanConverter,
  })
  withToggle = false;

  /**
   * Whether to allow the answer to be collapsed when the text is taller than the specified `--atomic-crga-collapsed-height` value (16rem by default).
   */
  @property({type: Boolean, converter: booleanConverter})
  collapsible = false;

  /**
   * The maximum height (in rem units) of the answer when collapsed.
   */
  @property({type: Number, attribute: 'max-collapsed-height'})
  maxCollapsedHeight = this.DEFAULT_COLLAPSED_HEIGHT;

  /**
   * @internal
   * The unique identifier of the answer configuration to use to generate the answer.
   */
  @property({type: String, attribute: 'answer-configuration-id'})
  answerConfigurationId?: string;

  /**
   * A list of fields to include with the citations used to generate the answer.
   *
   * In JavaScript, set the property to an array of strings. In HTML, set the attribute to a stringified JSON array, for example:
   * ```html
   *  <atomic-insight-generated-answer fields-to-include-in-citations='["fieldA", "fieldB"]'></atomic-insight-generated-answer>
   * ```
   */
  @property({
    type: String,
    attribute: 'fields-to-include-in-citations',
    converter: AtomicInsightGeneratedAnswer.fieldsToIncludeInCitationsConverter,
  })
  fieldsToIncludeInCitations?: string[] | string;

  /**
   * Whether to disable citation anchoring.
   */
  @property({
    type: Boolean,
    attribute: 'disable-citation-anchoring',
    converter: booleanConverter,
  })
  disableCitationAnchoring = false;

  @state()
  bindings!: InsightBindings;

  @state()
  public error!: Error;

  @bindStateToController('generatedAnswer', {
    onUpdateCallbackMethod: 'onGeneratedAnswerStateUpdate',
  })
  @state()
  private generatedAnswerState!: InsightGeneratedAnswerState;
  public generatedAnswer!: InsightGeneratedAnswer;

  @bindStateToController('searchStatus')
  @state()
  private searchStatusState!: InsightSearchStatusState;
  public searchStatus!: InsightSearchStatus;

  @state()
  private copied = false;

  @state()
  private copyError = false;

  private ariaMessage = new AriaLiveRegionController(this, 'generated-answer', false, true);
  private ariaErrorMessage = new AriaLiveRegionController(this, 'generated-answer-error', true);
  private ariaCopyMessage = new AriaLiveRegionController(this, 'generated-answer-copy', true);

  constructor() {
    super();

    new ValidatePropsController(
      this,
      () => ({maxCollapsedHeight: this.maxCollapsedHeight}),
      AtomicInsightGeneratedAnswer.propsSchema,
      // TODO: V4: KIT-5197 - Remove skipValidation flag
      false
    );
  }

  public initialize() {
    this.controller = new GeneratedAnswerController(this, {
      withToggle: this.withToggle,
      getGeneratedAnswer: () => this.generatedAnswer,
      getGeneratedAnswerState: () => this.generatedAnswerState,
      getSearchStatusState: () => this.searchStatusState,
      getBindings: () => this.bindings,
    });

    this.generatedAnswer = buildInsightGeneratedAnswer(this.bindings.engine, {
      initialState: {
        ...(this.withToggle && {isVisible: this.controller.data.isVisible}),
        responseFormat: {
          contentFormat: ['text/markdown', 'text/plain'],
        },
      },
      ...(this.answerConfigurationId && {
        answerConfigurationId: this.answerConfigurationId,
      }),
      fieldsToIncludeInCitations: this.getCitationFields(),
    });
    this.searchStatus = buildInsightSearchStatus(this.bindings.engine);

    this.controller.insertFeedbackModal();

    if (window.ResizeObserver && this.collapsible) {
      const debouncedAdaptAnswerHeight = debounce(() => this.adaptAnswerHeight(), 100);
      this.resizeObserver = new ResizeObserver(debouncedAdaptAnswerHeight);
      this.resizeObserver.observe(this);
    }
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.resizeObserver?.disconnect();
  }

  protected willUpdate(changedProperties: PropertyValueMap<this>) {
    this.deprecatedPropertyWarnings.track(changedProperties);
    this.deprecatedPropertyWarnings.warn(this.bindings?.engine?.logger);
    warnOnCommaSeparatedFieldList(
      this,
      this.bindings?.engine?.logger,
      'fields-to-include-in-citations',
      this.fieldsToIncludeInCitations
    );
    if (changedProperties.has('generatedAnswerState' as keyof this)) {
      const oldState = changedProperties.get('generatedAnswerState' as keyof this) as
        | InsightGeneratedAnswerState
        | undefined;
      if (oldState && this.generatedAnswerState?.expanded !== oldState?.expanded) {
        const container = this.getAnswerContainer();
        if (container) {
          this.toggleClass(container, 'answer-collapsed', !this.generatedAnswerState.expanded);
        }
      }
    }
  }

  @bindingGuard()
  @errorGuard()
  render() {
    const contentClasses =
      'mx-auto mt-0 mb-4 border border-neutral shadow-lg bg-background rounded-lg text-on-background';

    if (this.hasNoAnswerGenerated) {
      if (this.generatedAnswerState?.cannotAnswer && this.hasCustomNoAnswerMessage) {
        return html`
          <div>
            <aside
              class=${contentClasses}
              part="container"
              aria-label=${this.bindings.i18n.t('generated-answer-title')}
            >
              <div part="generated-content">
                ${this.renderCardHeaderWrapper()}
                ${when(
                  this.isAnswerVisible,
                  () => html`<article>${renderCustomNoAnswerMessage()}</article>`
                )}
              </div>
            </aside>
          </div>
        `;
      }
      return nothing;
    }

    return html`
      <div>
        <aside
          class=${contentClasses}
          part="container"
          aria-label=${this.bindings.i18n.t('generated-answer-title')}
          aria-describedby=${this.isAnswerVisible ? DISCLAIMER_ID : nothing}
        >
          <div part="generated-content">
            ${this.renderCardHeaderWrapper()}
            ${when(
              this.isAnswerVisible,
              () =>
                html` <div part="generated-content-container" class="px-6 pb-6">
                  <article>${this.renderContent()}</article>
                  ${renderDisclaimer({
                    props: {
                      i18n: this.bindings.i18n,
                    },
                  })}
                </div>`
            )}
          </div>
        </aside>
      </div>
    `;
  }

  // Used by bindStateToController decorator via onUpdateCallbackMethod option
  public onGeneratedAnswerStateUpdate = () => {
    if (this.generatedAnswerState.isVisible !== this.controller.data.isVisible) {
      this.controller.data = {
        ...this.controller.data,
        isVisible: this.generatedAnswerState.isVisible,
      };
      this.controller.writeStoredData(this.controller.data);
    }

    const status = this.controller.getGeneratedAnswerStatus();
    if (this.controller.isStatusAssertive()) {
      this.ariaMessage.message = '';
      this.ariaErrorMessage.message = status;
    } else {
      this.ariaErrorMessage.message = '';
      this.ariaMessage.message = status;
    }
  };

  private get hasNoAnswerGenerated() {
    return this.controller.hasNoAnswerGenerated;
  }

  private get isAnswerVisible() {
    return this.controller.isAnswerVisible;
  }

  private get toggleTooltip() {
    return this.controller.getToggleTooltip();
  }

  private get copyToClipboardTooltip() {
    return this.controller.getCopyToClipboardTooltip(this.copied, this.copyError);
  }

  private get hasCustomNoAnswerMessage() {
    return getNamedSlotContent(this, 'no-answer-message').length > 0;
  }

  private async copyToClipboard(answer: string) {
    await this.controller.copyToClipboard(
      answer,
      () => {
        this.copied = true;
        this.ariaCopyMessage.message = this.bindings.i18n.t('generated-answer-copied');
        setTimeout(() => {
          this.copied = false;
        }, 2000);
      },
      () => {
        this.copyError = true;
        this.ariaCopyMessage.message = this.bindings.i18n.t('failed-to-copy-generated-answer');
        setTimeout(() => {
          this.copyError = false;
        }, 2000);
      }
    );
  }

  private clickOnShowButton() {
    this.controller.clickOnShowButton();
  }

  private getCitationFields() {
    // Defensive: handle both string and array for backward compatibility
    // TODO V4 (KIT-5306): remove string handling
    let fields: string[] = [];
    if (Array.isArray(this.fieldsToIncludeInCitations)) {
      fields = this.fieldsToIncludeInCitations;
    } else if (typeof this.fieldsToIncludeInCitations === 'string') {
      fields = this.fieldsToIncludeInCitations
        .split(',')
        .map((f) => f.trim())
        .filter((f) => f.length > 0);
    }
    return fields.concat(this.REQUIRED_FIELDS_TO_INCLUDE_IN_CITATIONS);
  }

  private validateMaxCollapsedHeight(): number {
    const isValid =
      this.maxCollapsedHeight >= this.MIN_COLLAPSED_HEIGHT &&
      this.maxCollapsedHeight <= this.MAX_COLLAPSED_HEIGHT;

    if (!isValid) {
      console.warn(
        `max-collapsed-height (${this.maxCollapsedHeight}rem) is out of the valid range (${this.MIN_COLLAPSED_HEIGHT}rem - ${this.MAX_COLLAPSED_HEIGHT}rem). Falling back to default value (${this.DEFAULT_COLLAPSED_HEIGHT}rem).`
      );
    }

    return isValid ? this.maxCollapsedHeight : this.DEFAULT_COLLAPSED_HEIGHT;
  }

  private toggleClass(element: Element, className: string, condition: boolean) {
    element.classList.toggle(className, condition);
  }

  private adaptAnswerHeight() {
    const answerHeight = this.shadowRoot
      ?.querySelector('[part="generated-text"]')
      ?.getBoundingClientRect().height;

    if (answerHeight) {
      const rootFontSize = parseFloat(getComputedStyle(document.documentElement).fontSize);

      const nextFullAnswerHeight = answerHeight / rootFontSize;
      if (this.fullAnswerHeight !== nextFullAnswerHeight) {
        this.fullAnswerHeight = nextFullAnswerHeight;
        this.requestUpdate();
      }

      this.updateAnswerHeight();
    }
  }

  private getAnswerContainer() {
    return this.shadowRoot?.querySelector('[part="generated-container"]');
  }

  private getAnswerFooter() {
    return this.shadowRoot?.querySelector('[part="generated-answer-footer"]');
  }

  private setCSSVariable(variableName: string, value: string) {
    const container = this.getAnswerContainer();
    if (container) {
      (container as HTMLElement).style.setProperty(variableName, value);
    }
  }

  private updateAnswerHeight() {
    const container = this.getAnswerContainer() as HTMLElement;
    const footer = this.getAnswerFooter();
    const maxHeight = this.validateMaxCollapsedHeight();

    if (!container || !footer) {
      return;
    }

    if (this.fullAnswerHeight! > maxHeight) {
      this.setCSSVariable('--atomic-crga-collapsed-height', `${maxHeight}rem`);
      this.toggleClass(container, 'answer-collapsed', !this.generatedAnswerState.expanded);
      this.toggleClass(footer, 'is-collapsible', true);
      this.toggleClass(footer, 'generating-label-visible', this.generatedAnswerState.isStreaming);
    } else {
      this.toggleClass(container, 'answer-collapsed', false);
      this.toggleClass(footer, 'is-collapsible', false);
      this.toggleClass(footer, 'generating-label-visible', false);
    }
  }

  private clickDislike() {
    this.controller.clickDislike();
  }

  private clickLike() {
    this.controller.clickLike();
  }

  private renderCitationsList() {
    const {citations} = this.generatedAnswerState ?? {};

    return renderCitations({
      props: {
        citations,
        i18n: this.bindings.i18n,
        buildInteractiveCitation: (citation) =>
          buildInsightInteractiveCitation(this.bindings.engine, {
            options: {citation},
          }),
        logCitationHover: (citationId, citationHoverTimeMs) => {
          this.generatedAnswer?.logCitationHover(citationId, citationHoverTimeMs);
        },
        disableCitationAnchoring: this.disableCitationAnchoring,
      },
    });
  }

  private renderFeedbackAndCopyButtonsWrapper() {
    return renderFeedbackAndCopyButtons({
      props: {
        i18n: this.bindings.i18n,
        generatedAnswerActionsState: {
          liked: this.generatedAnswerState.liked,
          disliked: this.generatedAnswerState.disliked,
          isStreaming: this.generatedAnswerState.isStreaming,
          isLoading: this.generatedAnswerState.isLoading,
          answer: this.generatedAnswerState.answer,
        },
        copied: this.copied,
        copyError: this.copyError,
        getCopyToClipboardTooltip: () => this.copyToClipboardTooltip,
        onClickLike: () => this.clickLike(),
        onClickDislike: () => this.clickDislike(),
        onCopyToClipboard: (answer) => this.copyToClipboard(answer),
      },
    });
  }

  private renderContent() {
    const generatedAnswer = {
      ...this.generatedAnswerState,
    };
    return renderAnswerContent({
      props: {
        i18n: this.bindings.i18n,
        generatedAnswer: generatedAnswer,
        collapsible:
          this.collapsible && (this.fullAnswerHeight ?? 0) > this.validateMaxCollapsedHeight(),
        renderFeedbackAndCopyButtonsSlot: () => this.renderFeedbackAndCopyButtonsWrapper(),
        renderCitationsSlot: () => html`${this.renderCitationsList()}`,
        onRetry: () => this.generatedAnswer?.retry(),
        onClickShowButton: () => this.clickOnShowButton(),
      },
    });
  }

  private renderCardHeaderWrapper() {
    return renderCardHeader({
      props: {
        i18n: this.bindings.i18n,
        isAnswerVisible: this.isAnswerVisible,
        toggleTooltip: this.toggleTooltip,
        withToggle: this.withToggle,
        onToggle: (checked: boolean) => {
          checked ? this.generatedAnswer?.show() : this.generatedAnswer?.hide();
        },
      },
    });
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'atomic-insight-generated-answer': AtomicInsightGeneratedAnswer;
  }
}
