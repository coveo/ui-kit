import {warnDeprecationOnce} from 'c/quanticUtils';
import {LightningElement, api} from 'lwc';

/** @typedef {import("coveo").SortCriterion} SortCriterion */

/**
 * The `QuanticSortOption` component defines a sort option for a `c-quantic-sort` component.
 * It must therefore be defined within a `c-quantic-sort` component.
 *
 * A sort option is a criterion that the end user can select to sort the query results.
 * @category Search
 * @category Insight Panel
 * @example
 * <c-quantic-sort-option></c-quantic-sort-option>
 */
export default class QuanticSortOption extends LightningElement {
  /**
   * The label of the sort option.
   * @api
   * @type {string}
   */
  @api label;
  /**
   * The value of the sort option.
   * @deprecated Ignored: `c-quantic-sort` computes the value from the `criterion`. Remove this property.
   * @api
   * @type {string}
   */
  @api value;
  /**
   * The criterion to use when sorting query results.
   * @api
   * @type {SortCriterion}
   */
  @api criterion;

  connectedCallback() {
    if (this.value !== undefined && this.value !== null) {
      warnDeprecationOnce(
        'c-quantic-sort-option.value',
        'The "value" property of c-quantic-sort-option is ignored, because c-quantic-sort computes it from the "criterion" property, and the next major version removes it. Remove "value" from every c-quantic-sort-option.'
      );
    }
  }
}
