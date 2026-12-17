import {getResultFromHeadlessState} from 'c/quanticHeadlessLoader';
import {parseXML} from 'c/quanticUtils';
import {LightningElement, api} from 'lwc';

const MIN_MAX_NUMBER_OF_PARTS = 3;

/** @typedef {import("coveo").Result} Result */

/**
 * The `QuanticResultPrintableUri` component displays the URI, or path, to access a result.
 * @category Result Template
 * @example
 * <c-quantic-result-printable-uri engine-id={engineId} result={result} max-number-of-parts="3"></c-quantic-result-printable-uri>
 */
export default class QuanticResultPrintableUri extends LightningElement {
  /**
   * The ID of the engine instance the component registers to.
   * @api
   * @type {string}
   */
  @api engineId;
  /**
   * The unique ID of the result. When set, the result is read from the Headless state
   * instead of being received as a property, so no result object crosses component boundaries.
   * @api
   * @type {string}
   */
  @api resultId;
  /**
   * The result, when the parent passes the object instead of its ID.
   * @api
   * @type {Result}
   */
  @api
  get result() {
    if (this.resultId) {
      return getResultFromHeadlessState(this.engineId, this.resultId);
    }
    return this._result;
  }
  set result(result) {
    this._result = result;
  }
  _result;

  get resultForChildren() {
    return this.resultId ? undefined : this._result;
  }
  /**
   * The maximum number of URI parts to display. This has to be over the minimum of `3` in order to be effective. Putting `Infinity` will disable the ellipsis.
   * @api
   * @type {number}
   * @defaultValue `5`
   */
  @api maxNumberOfParts = 5;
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

  /** @type {boolean} */
  isExpanded = false;
  /** @type {string} */
  error;

  renderedCallback() {
    if (this.maxNumberOfParts < MIN_MAX_NUMBER_OF_PARTS) {
      console.error(
        `The provided value of ${this.maxNumberOfParts} for the maxNumberOfParts option is inadequate. The provided value must be at least ${MIN_MAX_NUMBER_OF_PARTS}.`
      );
      this.error = `${this.template.host.localName} Error`;
    }
  }

  expandParents() {
    this.isExpanded = true;
  }

  get allParents() {
    const parentsXml = parseXML(`${this.result.raw.parents}`);
    const parents = Array.from(parentsXml.getElementsByTagName('parent'));
    return parents.map((parent, index) => ({
      id: index,
      name: parent.getAttribute('name'),
      uri: parent.getAttribute('uri'),
      isFolded: false,
      classes: index === parents.length - 1 ? 'slds-truncate' : '',
    }));
  }

  get foldedParents() {
    if (this.allParents.length <= this.maxNumberOfParts || this.isExpanded) {
      return this.allParents;
    }
    return [
      ...this.allParents.slice(0, this.maxNumberOfParts - 1),
      {id: 'separator', name: '...', isFolded: true},
      this.allParents.slice(-1)[0],
    ];
  }

  get shouldDisplayPrintableUriLink() {
    return this.allParents.length === 0;
  }
}
