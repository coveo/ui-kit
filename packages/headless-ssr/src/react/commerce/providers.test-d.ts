import {
  type CommerceEngine,
  defineBreadcrumbManager,
  defineProductList,
  type InferHydratedState,
  type InferStaticState,
} from '../../commerce.index.js';
import type {ComponentProps} from 'react';
import {describe, expectTypeOf, it} from 'vitest';
import {defineCommerceEngine} from './commerce-engine.js';
import {buildProviderWithDefinition} from './index.js';
import {buildTestCommerceEngineConfiguration} from '../__tests__/sample-engine-configuration.js';

const {listingEngineDefinition, standaloneEngineDefinition} = defineCommerceEngine({
  configuration: buildTestCommerceEngineConfiguration(),
  controllers: {productList: defineProductList()},
});

const ListingProvider = buildProviderWithDefinition(listingEngineDefinition);

// How a framework that types the data its server sends, such as React Router, types the static
// state: every function becomes `undefined`.
type SentToTheBrowser<T> = T extends (...args: never[]) => unknown
  ? undefined
  : T extends object
    ? {[K in keyof T]: SentToTheBrowser<T[K]>}
    : T;

describe('buildProviderWithDefinition', () => {
  it('should take the static state of its definition, as fetchStaticState returns it', () => {
    expectTypeOf<ComponentProps<typeof ListingProvider>['staticState']>().toEqualTypeOf<
      InferStaticState<typeof listingEngineDefinition>
    >();
  });

  it('should refuse the static state of another definition', () => {
    expectTypeOf<InferStaticState<typeof standaloneEngineDefinition>>().not.toExtend<
      ComponentProps<typeof ListingProvider>['staticState']
    >();
  });

  it('should take the static state as typed by a framework that types the data its server sends', () => {
    const {searchEngineDefinition} = defineCommerceEngine({
      configuration: buildTestCommerceEngineConfiguration(),
      controllers: {breadcrumbManager: defineBreadcrumbManager()},
    });
    const SearchProvider = buildProviderWithDefinition(searchEngineDefinition);

    expectTypeOf<SentToTheBrowser<InferStaticState<typeof searchEngineDefinition>>>().toExtend<
      ComponentProps<typeof SearchProvider>['staticState']
    >();
  });
});

describe('the StateProvider of an engine definition', () => {
  type StateProviderProps = ComponentProps<typeof listingEngineDefinition.StateProvider>;

  it('should take the controllers of its definition, static or hydrated', () => {
    expectTypeOf<StateProviderProps['controllers']>().toEqualTypeOf<
      | InferStaticState<typeof listingEngineDefinition>['controllers']
      | InferHydratedState<typeof listingEngineDefinition>['controllers']
    >();
  });

  it('should name the controllers of the page, the baked-in ones included', () => {
    expectTypeOf<keyof StateProviderProps['controllers']>().toEqualTypeOf<
      'productList' | 'parameterManager' | 'context' | 'cart'
    >();
  });

  it('should take the hydrated engine', () => {
    expectTypeOf<StateProviderProps['engine']>().toEqualTypeOf<CommerceEngine | undefined>();
  });
});
