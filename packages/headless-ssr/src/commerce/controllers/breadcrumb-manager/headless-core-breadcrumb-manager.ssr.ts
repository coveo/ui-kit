import type {BreadcrumbManager, BreadcrumbManagerState} from '@coveo/headless/commerce';
import {buildProductListing} from '@coveo/headless/commerce';
import {buildSearch} from '@coveo/headless/commerce';
import {SolutionType} from '../../types/controller-constants.js';
import type {SearchAndListingControllerDefinition} from '../../types/controller-definitions.js';

export type {BreadcrumbManager, BreadcrumbManagerState};

export type BreadcrumbManagerDefinition = SearchAndListingControllerDefinition<BreadcrumbManager>;

/**
 * Defines a `BreadcrumbManager` controller instance.
 * @group Definers
 *
 * @returns The `BreadcrumbManager` controller definition.
 */
export function defineBreadcrumbManager(): BreadcrumbManagerDefinition {
  return {
    listing: true,
    search: true,
    build: (engine, {solutionType, enableResults}) =>
      solutionType === SolutionType.listing
        ? buildProductListing(engine, {enableResults: enableResults.listing}).breadcrumbManager()
        : buildSearch(engine, {enableResults: enableResults.search}).breadcrumbManager(),
  };
}
