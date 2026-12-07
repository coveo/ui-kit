import navigateToRecord from '@salesforce/label/c.quantic_NavigateToRecord';
import opensInBrowserTab from '@salesforce/label/c.quantic_OpensInBrowserTab';
import {
  getHeadlessBundle,
  getHeadlessEnginePromise,
} from 'c/quanticHeadlessLoader';
import {
  ResultUtils,
  unwrapLockerProxiedObject,
  warnDeprecatedPropertyOnce,
} from 'c/quanticUtils';
import {NavigationMixin} from 'lightning/navigation';
import {LightningElement, api} from 'lwc';

/**
 * Some document types cannot be opened directly in Salesforce, so we navigate to their parent record (e.g., CaseComment and FeedComment).
 */
const documentTypesRequiringParentRecord = ['CaseComment', 'FeedComment'];

const COMPONENT_NAME = 'c-quantic-result-link';
const DEFAULT_FIELD = 'title';

/** @typedef {import("coveo").Result} Result */
/** @typedef {import("coveo").SearchEngine} SearchEngine */

/**
 * The `QuanticResultLink` component creates a clickable link from a result that points to the original item.
 * If the result is a Salesforce record or a Salesforce Knowledge article it will open the link in a new Salesforce console subtab.
 * Otherwise, it will open the link in the browser tab.
 * @category Result Template
 * @example
 * <c-quantic-result-link engine-id={engineId} result={result} target="_blank"></c-quantic-result-link>
 */
export default class QuanticResultLink extends NavigationMixin(
  LightningElement
) {
  /**
   * The ID of the engine instance the component registers to.
   * @api
   * @type {string}
   */
  @api engineId;
  /**
   * The [result item](https://docs.coveo.com/en/headless/latest/reference/interfaces/Search.Result.html).
   * @api
   * @type {Result}
   */
  @api
  get result() {
    return this._result;
  }
  set result(result) {
    this._result = unwrapLockerProxiedObject(result);
  }
  /**
   * Where to display the linked URL, as the name for a browsing context (a tab, window, or `<iframe>`).
   * The following keywords have special meanings for where to load the URL:
   *   - `_self`: the current browsing context. (Default)
   *   - `_blank`: usually a new tab, but users can configure their browsers to open a new window instead.
   *   - `_parent`: the parent of the current browsing context. If there’s no parent, this behaves as `_self`.
   *   - `_top`: the topmost browsing context (the "highest" context that’s an ancestor of the current one). If there are no ancestors, this behaves as `_self`.
   * @api
   * @type {string}
   * @defaultValue `'_self'`
   */
  @api target = '_self';
  /**
   * A function used to set focus to the link.
   * @api
   * @type {VoidFunction}
   */
  @api setFocus() {
    const focusTarget = this.template.querySelector('a');
    if (focusTarget) {
      // @ts-ignore
      focusTarget.focus();
    }
  }
  /**
   * The result field to display as the link text.
   * @api
   * @type {string}
   * @defaultValue `'title'`
   */
  @api
  get field() {
    return this._field ?? this._displayedField ?? DEFAULT_FIELD;
  }
  set field(value) {
    this._field = value;
  }
  /**
   * The result field to display as the link text.
   * @api
   * @type {string}
   * @defaultValue `'title'`
   * @deprecated Use `field` instead.
   */
  @api
  get displayedField() {
    return this.field;
  }
  set displayedField(value) {
    if (value !== undefined) {
      warnDeprecatedPropertyOnce(COMPONENT_NAME, 'displayedField', 'field');
    }
    this._displayedField = value;
  }

  /** @type {string} */
  _field;
  /** @type {string} */
  _displayedField;
  /** @type {SearchEngine} */
  engine;
  /** @type {AnyHeadless} */
  headless;
  /** @type {Result} */
  _result;
  /** @type {string} */
  salesforceRecordUrl;

  labels = {
    navigateToRecord,
    opensInBrowserTab,
  };

  connectedCallback() {
    getHeadlessEnginePromise(this.engineId)
      .then((engine) => {
        this.initialize(engine);
      })
      .catch((error) => {
        console.error(error.message);
      });

    if (this.isSalesforceLink) {
      this[NavigationMixin.GenerateUrl]({
        type: 'standard__recordPage',
        attributes: {
          recordId: this.recordIdAttribute,
          actionName: 'view',
        },
      }).then((url) => {
        this.salesforceRecordUrl = url;
      });
    }
  }

  /**
   * @param {SearchEngine} engine
   */
  initialize = (engine) => {
    this.headless = getHeadlessBundle(this.engineId);
    this.engine = engine;
    ResultUtils.bindClickEventsOnResult(
      this.engine,
      this.result,
      this.template,
      this.headless.buildInteractiveResult
    );
  };

  handleClick(event) {
    if (this.shouldNavigateToSalesforceRecord) {
      event.preventDefault();
      this.navigateToSalesforceRecord(event);
    }
  }

  navigateToSalesforceRecord(event) {
    event.stopPropagation();
    const targetPageRef = {
      type: 'standard__recordPage',
      attributes: {
        recordId: this.recordIdAttribute,
        actionName: 'view',
      },
    };
    this[NavigationMixin.Navigate](targetPageRef);
  }

  get recordIdAttribute() {
    // Knowledge article uses the knowledge article version id to navigate.
    if (this.result?.raw?.sfkbid && this.result?.raw?.sfkavid) {
      return this.result.raw.sfkavid;
    }
    if (this.shouldOpenParentRecord) {
      return this.result?.raw?.sfparentid;
    }
    return this.result.raw.sfid;
  }

  get shouldOpenParentRecord() {
    return (
      documentTypesRequiringParentRecord.includes(
        this.result?.raw?.documenttype
      ) && this.result?.raw?.sfparentid
    );
  }

  /**
   * Checks if the Result type is Salesforce.
   */
  get isSalesforceLink() {
    return !!this.result?.raw?.sfid;
  }

  /**
   * Returns the result field to display as the link title.
   */
  get fieldToDisplay() {
    return this.result[this.field] || this.result.raw?.[this.field]
      ? this.field
      : 'clickUri';
  }

  get shouldNavigateToSalesforceRecord() {
    return this.isSalesforceLink && this.target === '_self';
  }

  /**
   * Returns the aria label value for the link.
   */
  get ariaLabelValue() {
    if (this.shouldNavigateToSalesforceRecord) {
      return this.labels.navigateToRecord;
    }
    return this.labels.opensInBrowserTab;
  }

  get hrefValue() {
    if (this.isSalesforceLink) {
      return this.salesforceRecordUrl;
    }
    return this.result.clickUri;
  }
}
