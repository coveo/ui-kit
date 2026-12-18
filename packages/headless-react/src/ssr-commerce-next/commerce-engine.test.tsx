import {defineProductList} from '@coveo/headless/ssr-commerce-next';
import {describe, expect, it} from 'vitest';
import {defineCommerceEngine} from './commerce-engine.js';
import {buildTestCommerceEngineConfiguration} from '../__tests__/sample-engine-configuration.js';

describe('defineCommerceEngine', () => {
  it('should expose one hook per controller, with useCommerceContext for the built-in context', () => {
    const {controllers} = defineCommerceEngine({
      configuration: buildTestCommerceEngineConfiguration(),
      controllers: {productList: defineProductList()},
    });

    expect(controllers.useProductList).toBeTypeOf('function');
    expect(controllers.useCart).toBeTypeOf('function');
    expect(controllers.useParameterManager).toBeTypeOf('function');
    expect(controllers.useCommerceContext).toBeTypeOf('function');
    expect(controllers).not.toHaveProperty('useContext');
  });

  it('should throw when a controller would get the hook of the built-in context', () => {
    expect(() =>
      defineCommerceEngine({
        configuration: buildTestCommerceEngineConfiguration(),
        controllers: {commerceContext: defineProductList()},
      })
    ).toThrow('would both get the useCommerceContext hook');
  });
});
