import {
  buildContext,
  type CommerceEngine,
  type Context,
  VERSION as HEADLESS_VERSION,
  loadConfigurationActions,
  loadContextActions,
} from '@coveo/headless/commerce';
import type {CurrencyCodeISO4217} from '@coveo/relay-event-types';
import {provide} from '@lit/context';
import i18next, {type i18n} from 'i18next';
import {type CSSResultGroup, css, html, LitElement, type PropertyValues} from 'lit';
import {customElement, property, state} from 'lit/decorators.js';
import {createBooleanConverter} from '@/src/converters/boolean-converter.js';
import {errorGuard} from '@/src/decorators/error-guard.js';
import {watch} from '@/src/decorators/watch';
import {withTailwindStyles} from '@/src/decorators/with-tailwind-styles.js';
import {ChildrenUpdateCompleteMixin} from '@/src/mixins/children-update-complete-mixin.js';
import {warnDeprecatedOnce} from '@/src/utils/deprecation-utils';
import {type InitializeEvent, markParentAsReady} from '@/src/utils/init-queue';
import {waitForAtomicChildrenToBeDefined} from '@/src/utils/initialization-common-utils';
import {type CommerceLocale, isCommerceLocale, withCountry} from '@/src/utils/locale-utils';
import {bindingsContext} from '../../common/context/bindings-context.js';
import {augmentAnalyticsConfigWithAtomicVersion} from '../../common/interface/analytics-config.js';
import type {CommonBindings} from '../../common/interface/bindings.js';
import {
  type BaseAtomicInterface,
  InterfaceController,
} from '../../common/interface/interface-controller.js';
import {type CommerceRecommendationStore, createCommerceRecommendationStore} from './store.js';
import {DeprecatedPropertyWarnings} from '@/src/utils/deprecation-utils';

export type CommerceBindings = CommonBindings<
  CommerceEngine,
  CommerceRecommendationStore,
  AtomicCommerceRecommendationInterface
>;

/**
 * The `atomic-commerce-recommendation-interface` component is meant to be used
 * as the parent of one or more `atomic-commerce-recommendation-list`
 * components. It handles the headless engine and localization
 * configurations.
 *
 * @slot default - The default slot where you can add child components to the interface.
 */
@customElement('atomic-commerce-recommendation-interface')
@withTailwindStyles
export class AtomicCommerceRecommendationInterface
  extends ChildrenUpdateCompleteMixin(LitElement)
  implements BaseAtomicInterface<CommerceEngine>
{
  private deprecatedPropertyWarnings = new DeprecatedPropertyWarnings(this, [
    {
      property: 'analytics',
      attribute: 'analytics',
      defaultValue: true,
      instruction: 'Use `disable-analytics` instead of setting it to `false`.',
      onlyWhenFalse: true,
    },
  ]);

  willUpdate(changedProperties: PropertyValues) {
    super.willUpdate(changedProperties);
    this.deprecatedPropertyWarnings.track(changedProperties);
    this.deprecatedPropertyWarnings.warn(this.engine?.logger);
  }

  @state()
  @provide({context: bindingsContext})
  public bindings: CommerceBindings = {} as CommerceBindings;
  /**
   * @deprecated Nothing sets this property. It will be removed in v4.
   */
  @state() public error!: Error;
  public context!: Context;
  private store: CommerceRecommendationStore;

  private interfaceController = new InterfaceController<CommerceEngine>(
    this,
    'CoveoAtomic',
    HEADLESS_VERSION
  );

  static styles: CSSResultGroup = [
    css`
      :host {
        display: block;
        height: inherit;
        width: inherit;
        & > slot {
          height: inherit;
        }
      }
    `,
  ];

  /**
   * The commerce interface i18next instance.
   */
  @property({type: Object, attribute: false}) i18n: i18n;

  /**
   * The commerce interface headless engine.
   */
  @property({type: Object, attribute: false}) engine?: CommerceEngine;

  /**
   * The CSS selector for the container the interface will scroll back to.
   */
  @property({type: String, attribute: 'scroll-container', reflect: true})
  scrollContainer: string = 'atomic-commerce-recommendation-interface';

  /**
   * The language assets path. By default, this will be a relative URL pointing to `./lang`.
   *
   * Example: "/mypublicpath/languages"
   *
   */
  @property({type: String, attribute: 'language-assets-path', reflect: true})
  languageAssetsPath: string = './lang';

  /**
   * The icon assets path. By default, this will be a relative URL pointing to `./assets`.
   *
   * Example: "/mypublicpath/icons"
   *
   */
  @property({type: String, attribute: 'icon-assets-path', reflect: true})
  iconAssetsPath: string = './assets';

  // TODO - (v4) KIT-4365: Remove the property and its attribute, and keep the interface language as
  // internal state that the InterfaceController can watch (KIT-5080).
  /**
   * The commerce interface language.
   *
   * Will default to the value set in the Headless engine context if not
   * provided.
   *
   * @deprecated Set the initial language in the `context` of the engine configuration, then call
   * `updateLocale({language})` to change it. Atomic v4 removes this property and its attribute.
   */
  @property({type: String, reflect: true}) language?: string;

  // TODO - (v4) KIT-6282: Make this the default behavior and remove the property.
  /**
   * Whether to localize the interface with the country of the commerce context as well as its
   * language, for example `fr-CA` rather than `fr`.
   *
   * Number, currency, and date formatting then follow the country: with the `en` language and the
   * `CA` country, a CAD price renders as `$1,000.10` rather than `CA$1,000.10`.
   *
   * When Atomic has translations for the regional locale (for example `pt-BR` or `zh-TW`), the
   * interface uses them instead of those of the language. To customize strings for such an
   * interface, register them under the regional locale.
   *
   * Atomic v4 always localizes with the country and removes this property and its
   * `localize-with-country` attribute. Set it now to preview the v4 formatting and translations of
   * your storefront.
   */
  @property({type: Boolean, attribute: 'localize-with-country', reflect: true})
  localizeWithCountry = false;

  // TODO - (v4) KIT-4990: Remove.
  /**
   * Whether to enable analytics.
   * @deprecated - Use `disable-analytics` instead (this defaults to `true`, while the replacement defaults to `false`).
   */
  @property({
    type: Boolean,
    converter: createBooleanConverter('disable-analytics', {silent: true}),
    reflect: true,
  })
  analytics: boolean = true;

  /**
   * Whether to disable analytics.
   */
  @property({
    type: Boolean,
    attribute: 'disable-analytics',
    reflect: true,
  })
  disableAnalytics = false;
  private i18Initialized: Promise<void>;

  public constructor() {
    super();
    this.store = createCommerceRecommendationStore();
    const {promise, resolve} = Promise.withResolvers<void>();
    this.i18Initialized = promise;
    this.i18n = i18next.createInstance(undefined, resolve);
  }

  public connectedCallback() {
    super.connectedCallback();
    this.addEventListener('atomic/initializeComponent', this.handleInitialization as EventListener);

    this.addEventListener('atomic/scrollToTop', this.scrollToTop as EventListener);
  }

  /**
   * Initializes the connection with an already preconfigured [headless commerce engine](https://docs.coveo.com/en/headless/latest/reference/interfaces/Commerce.CommerceEngine.html).
   */
  public initializeWithEngine(engine: CommerceEngine) {
    engine.dispatch(
      loadConfigurationActions(engine).updateAnalyticsConfiguration({
        trackingId: engine.configuration.analytics.trackingId,
        ...augmentAnalyticsConfigWithAtomicVersion(),
      })
    );

    return this.internalInitialization(() => {
      this.engine = engine;
    });
  }

  /**
   * Updates the locale settings for the commerce recommendation interface and
   * headless commerce engine. Only the provided properties will be updated.
   *
   * Calling this method affects the localization of the interface as well as
   * the catalog configuration being used by the Commerce API. If the resulting
   * language-country-currency combination matches no existing catalog
   * configuration in your Coveo organization, requests made through the
   * commerce engine will start failing.
   *
   * With `localize-with-country`, the country also drives the number, currency, and
   * date formatting of the interface.
   *
   * @param locale - The locale settings to update: `language`, the IETF language code tag (for example, `en`), `country`, the ISO-3166-1 country tag (for example, `US`), and `currency`, the ISO-4217 currency code (for example, `USD`). Each property is optional.
   *
   * @example
   * ```typescript
   * recommendationInterface.updateLocale({language: 'fr', country: 'CA', currency: 'CAD'});
   * ```
   */
  public updateLocale(locale: {
    language?: string;
    country?: string;
    currency?: CurrencyCodeISO4217;
  }): void;
  // TODO - (v4) KIT-5079: Remove the positional overload.
  /**
   * @deprecated Pass an object instead, for example `updateLocale({language: 'fr', country: 'CA', currency: 'CAD'})`.
   * @ignore The custom elements manifest keeps one entry per method: the object form.
   */
  public updateLocale(language?: string, country?: string, currency?: CurrencyCodeISO4217): void;
  /** @ignore The overloads above document this method. */
  public updateLocale(
    languageOrLocale?: string | CommerceLocale,
    countryArgument?: string,
    currencyArgument?: CurrencyCodeISO4217
  ): void {
    if (!this.interfaceController.engineIsCreated(this.engine) || !this.context) {
      return;
    }

    if (!isCommerceLocale(languageOrLocale)) {
      warnDeprecatedOnce(
        this.engine.logger,
        'Calling the `updateLocale` method of `atomic-commerce-recommendation-interface` with separate arguments',
        "Pass an object instead, for example `updateLocale({language: 'fr', country: 'CA', currency: 'CAD'})`."
      );
    }

    const {language, country, currency} = isCommerceLocale(languageOrLocale)
      ? languageOrLocale
      : {language: languageOrLocale, country: countryArgument, currency: currencyArgument};

    if (language || (country && this.localizeWithCountry)) {
      this.interfaceController.onLanguageChange(
        this.getLocale(
          language || this.context.state.language,
          country || this.context.state.country
        )
      );
    }

    if (this.isNewLocale(language, country, currency)) {
      const {setContext} = loadContextActions(this.engine);
      this.engine.dispatch(
        setContext({
          ...this.context.state,
          ...(language && {language}),
          ...(country && {country}),
          ...(currency && {currency}),
        })
      );
    }
  }

  @watch('analytics')
  @watch('disableAnalytics')
  public toggleAnalytics() {
    this.interfaceController.onAnalyticsChange();
  }

  @watch('iconAssetsPath')
  public updateIconAssetsPath() {
    this.store.state.iconAssetsPath = this.iconAssetsPath;
  }

  @watch('localizeWithCountry')
  public toggleLocalizeWithCountry() {
    if (!this.context) {
      return;
    }

    this.interfaceController.onLanguageChange(
      this.getLocale(this.context.state.language, this.context.state.country)
    );
  }

  // TODO - (v4) KIT-4365: Remove.
  @watch('language')
  public async updateLanguage() {
    if (!this.interfaceController.engineIsCreated(this.engine) || !this.language || !this.context) {
      return;
    }

    warnDeprecatedOnce(
      this.engine.logger,
      'The `language` property of `atomic-commerce-recommendation-interface`',
      'Set the initial language in the `context` of the engine configuration, then call `updateLocale({language})` to change it.'
    );

    this.context.setLanguage(this.language);

    return this.interfaceController.onLanguageChange(
      this.getLocale(this.language, this.context.state.country)
    );
  }

  public disconnectedCallback() {
    super.disconnectedCallback();

    this.removeEventListener(
      'atomic/initializeComponent',
      this.handleInitialization as EventListener
    );
    this.removeEventListener('atomic/scrollToTop', this.scrollToTop as EventListener);
  }

  @errorGuard()
  render() {
    return html`<slot></slot>`;
  }

  private handleInitialization = (event: InitializeEvent) => {
    this.interfaceController.onComponentInitializing(event);
  };

  private scrollToTop() {
    const scrollContainerElement = document.querySelector(this.scrollContainer);
    if (!scrollContainerElement) {
      this.bindings.engine.logger.warn(
        `Could not find the scroll container with the selector "${this.scrollContainer}". This will prevent UX interactions that require a scroll from working correctly. Please review the CSS selector in the scrollContainer option`
      );
      return;
    }

    scrollContainerElement.scrollIntoView();
  }

  private async internalInitialization(initEngine: () => void) {
    await Promise.all([this.interfaceController.onInitialization(initEngine), this.i18Initialized]);
    this.initContext();
    this.updateLanguage();
    this.bindings = this.getBindings();
    markParentAsReady(this);
    this.initLanguage();
    await waitForAtomicChildrenToBeDefined(this, this.bindings.engine.logger);
    await this.getUpdateComplete();
  }

  private initContext() {
    this.context = buildContext(this.engine!);
  }

  private getBindings(): CommerceBindings {
    return {
      engine: this.engine!,
      i18n: this.i18n,
      store: this.store,
      interfaceElement: this as AtomicCommerceRecommendationInterface,
    };
  }
  private initLanguage() {
    if (!this.context || this.language) {
      return;
    }

    this.interfaceController.onLanguageChange(
      this.getLocale(this.context.state.language, this.context.state.country)
    );
  }

  private getLocale(language: string, country?: string) {
    return this.localizeWithCountry ? withCountry(language, country) : language;
  }

  private isNewLocale(language?: string, country?: string, currency?: string) {
    if (!this.context) {
      return false;
    }

    return (
      (language && language !== this.context.state.language) ||
      (country && country !== this.context.state.country) ||
      (currency && currency !== this.context.state.currency)
    );
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'atomic-commerce-recommendation-interface': AtomicCommerceRecommendationInterface;
  }
}
