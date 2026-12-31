import {
  productContext as legacyProductContext,
  resultContext as legacyResultContext,
} from '@coveo/atomic-legacy/item-decorators';
import type {FoldedResult, Result} from '@coveo/headless';
import type {Product} from '@coveo/headless/commerce';
import {warnDeprecatedOnce} from '@/src/utils/deprecation-utils';

/**
 * Retrieves `Result` on a rendered `atomic-result`.
 *
 * @param element - The element that the event is dispatched to, which must be the child of a rendered `atomic-result`.
 * @returns A promise that resolves on initialization of the parent `atomic-result` element, or rejects when there is no parent `atomic-result` element.
 *
 * @deprecated Will be removed in Atomic v4. Use `fetchResultContext` from `@coveo/atomic` instead.
 */
export function resultContext<T extends Result | FoldedResult = Result>(element: Element) {
  warnDeprecatedOnce(console, '`resultContext`', 'Use `fetchResultContext` instead.');
  return legacyResultContext<T>(element);
}

/**
 * Retrieves `Product` on a rendered `atomic-product`.
 *
 * @param element - The element that the event is dispatched to, which must be the child of a rendered `atomic-product`.
 * @returns A promise that resolves on initialization of the parent `atomic-product` element, or rejects when there is no parent `atomic-product` element.
 *
 * @deprecated Will be removed in Atomic v4. Use `fetchProductContext` from `@coveo/atomic` instead.
 */
export function productContext<T extends Product>(element: Element) {
  warnDeprecatedOnce(console, '`productContext`', 'Use `fetchProductContext` instead.');
  return legacyProductContext<T>(element);
}
