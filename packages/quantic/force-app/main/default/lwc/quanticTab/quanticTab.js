import {
  registerComponentForInit,
  initializeWithHeadless,
  getHeadlessBundle,
} from 'c/quanticHeadlessLoader';
import {warnDeprecationOnce} from 'c/quanticUtils';
import {LightningElement, api, track} from 'lwc';

/** @typedef {import("coveo").SearchEngine} SearchEngine */
/** @typedef {import("coveo").Tab} Tab */

/**
 * The `QuanticTab` component allows the end user to view a subset of results.
 * @category Search
 * @category Insight Panel
 * @example
 * <c-quantic-tab engine-id={engineId} name="community" label="Community" expression="@objecttype==&quot;Message&quot;" is-active></c-quantic-tab>
 */
export default class QuanticTab extends LightningElement {
  /**
   * The ID of the engine instance the component registers to.
   * @api
   * @type {string}
   */
  @api engineId;
  /**
   * A unique identifier for the tab. The value will be used as the originLevel2 when the tab is active.
   * When not set, the `label` is used instead. Quantic v4 makes this property required: a tab without it displays an error.
   * @api
   * @type {string}
   */
  @api name;
  /**
   * The label to display on the tab.
   * @api
   * @type {string}
   */
  @api label;
  /**
   * The constant query expression or filter that the Tab should add to any outgoing query.
   * @api
   * @type {string}
   */
  @api expression = '';
  /**
   * Whether to clear the filters when the active tab changes.
   * @api
   * @type {boolean}
   */
  @api get clearFiltersOnTabChange() {
    return this._clearFiltersOnTabChange;
  }
  set clearFiltersOnTabChange(value) {
    if (value === false) {
      this._clearFiltersOnTabChange = false;
    } else {
      this._clearFiltersOnTabChange = true;
    }
  }
  _clearFiltersOnTabChange = false;
  /**
   * Whether the tab should be active.
   * @api
   * @type {boolean}
   * @defaultValue `false`
   */
  @api get isActive() {
    return this._isActive;
  }
  set isActive(isActive) {
    this._isActive = isActive;
  }
  _isActive = false;

  /** @type {boolean} */
  @track shouldDisplay;

  /** @type {Tab} */
  tab;
  /** @type {Function} */
  unsubscribe;
  /** @type {Function} */
  unsubscribeSearchStatus;
  /** @type {AnyHeadless} */
  headless;
  /** @type {boolean} */
  hasInitializationError = false;

  connectedCallback() {
    if (this.name === undefined || this.name === null) {
      warnDeprecationOnce(
        'c-quantic-tab.name',
        'A c-quantic-tab without the "name" property uses its "label" as its identifier. The "name" property will be required in the next major version. Set "name" on every c-quantic-tab, using the value of its "label" to keep the same identifier.'
      );
    }
    registerComponentForInit(this, this.engineId);
  }

  renderedCallback() {
    initializeWithHeadless(this, this.engineId, this.initialize);
    this.dispatchEvent(
      new CustomEvent('quantic__tabrendered', {bubbles: true})
    );
  }

  /**
   * @param {SearchEngine} engine
   */
  initialize = (engine) => {
    this.headless = getHeadlessBundle(this.engineId);
    this.tab = this.headless.buildTab(engine, {
      options: {
        expression: this.expression,
        id: this.name ?? this.label,
        clearFiltersOnTabChange: this.clearFiltersOnTabChange,
      },
      initialState: {
        isActive: this.isActive,
      },
    });
    this.searchStatus = this.headless.buildSearchStatus(engine);

    this.unsubscribe = this.tab.subscribe(() => this.updateState());
    this.unsubscribeSearchStatus = this.searchStatus.subscribe(() =>
      this.updateState()
    );
  };

  disconnectedCallback() {
    this.unsubscribe?.();
    this.unsubscribeSearchStatus?.();
  }

  updateState() {
    this._isActive = this.tab?.state?.isActive;
    this.shouldDisplay = this.searchStatus?.state?.firstSearchExecuted;
  }

  @api select() {
    this.tab.select();
  }

  get tabClass() {
    return `slds-button slds-tabs_default__item tab_button ${
      this.isActive ? 'slds-is-active' : ''
    }`;
  }

  get isPressed() {
    // convert type boolean to type string for attribute aria-pressed
    return `${this.isActive}`;
  }

  /**
   * Sets the component in the initialization error state.
   */
  setInitializationError() {
    this.hasInitializationError = true;
  }
}
