import {createAction} from '@reduxjs/toolkit';
import type {NumericRangeRequest} from '../../facets/range-facets/numeric-facet-set/interfaces/request.js';
import type {SortCriterion} from '../sort/sort.js';

export interface Parameters {
  /**
   * A record of the facets, where the key is the facet id, and the value is an array containing the selected values.
   */
  f?: Record<string, string[]>;

  /**
   * A record of the category facets, where the key is the facet id, and the value is an array containing the parts of the selected path.
   */
  cf?: Record<string, string[]>;

  /**
   * A record of the numeric facets, where the key is the facet id, and the value is an array containing the selected numeric ranges.
   */
  nf?: Record<string, NumericRangeRequest[]>;

  /**
   * A record of manual numeric facets, where the key is the facet id, and the the value is an array containing the selected manual numeric ranges.
   */
  mnf?: Record<string, NumericRangeRequest[]>;

  /**
   * The sort expression to order returned results by.
   */
  sortCriteria?: SortCriterion;

  /**
   * The zero-based index of the active page.
   */
  page?: number;

  /**
   * The number of results per page.
   */
  perPage?: number;
}

export type DefaultParameters = Pick<Parameters, 'perPage' | 'sortCriteria'>;

/**
 * Restores the page size and sort that were in effect when the parameter manager was built, without recording them as parameters, so that they stay out of the URL.
 */
export const restoreDefaultParameters = createAction<DefaultParameters>(
  'commerce/parameters/restoreDefaultParameters'
);
