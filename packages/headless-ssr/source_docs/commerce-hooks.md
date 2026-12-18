---
title: Commerce Controller hooks
group: Guides
slug: guides/commerce-hooks
---

# Commerce controller hooks

The React `defineCommerceEngine()` of `@coveo/headless-ssr/react/commerce` returns one hook per controller of the engine definition.
A hook gives a component the state of its controller and, once the page is hydrated, its methods, without passing props through every component.

## Define the engine

Declare the controllers of your pages in the engine definition.
This example includes a summary and a product list:

```ts
// lib/commerce-engine.ts

import {
  type CommerceEngineDefinitionOptions,
  defineCommerceEngine,
  defineProductList,
  defineSummary,
  getSampleCommerceEngineConfiguration,
} from '@coveo/headless-ssr/react/commerce';

const config = {
  configuration: await getSampleCommerceEngineConfiguration(),
  controllers: {
    summary: defineSummary(),
    productList: defineProductList(),
  },
} satisfies CommerceEngineDefinitionOptions;

const engineDefinition = defineCommerceEngine(config);

export const {listingEngineDefinition, searchEngineDefinition, standaloneEngineDefinition} =
  engineDefinition;

export const {useEngine, useHydration} = engineDefinition;

export const {useSummary, useProductList, useCart, useCommerceContext, useParameterManager} =
  engineDefinition.controllers;
```

`defineCommerceEngine()` returns:

- One `use<Name>` hook per controller, named after its key in the controllers map: `productList` gives `useProductList`.
- `useCart` and `useCommerceContext`, the hooks of the built-in `cart` and `context` controllers, which work on every kind of page.
- `useParameterManager`, the hook of the built-in `parameterManager` controller, which works on listing and search pages, not on standalone ones.
- `useHydration`, which returns the hydration `status` of the page: `static`, `hydrated` or `error`.
- `useEngine`, which returns the hydrated engine, or `undefined` before hydration.

## Use the hooks in components

A controller hook returns `state` and `methods`.
They are the state and methods of the Headless controller: see the {@link Commerce | Commerce reference} for each controller.

Before hydration, including on the server, `methods` is `undefined`: the components render the static state.

```tsx
'use client';

import {useCart, useProductList} from '../lib/commerce-engine';

export default function ProductList() {
  const {state} = useProductList();
  const {state: cartState, methods: cartMethods} = useCart();

  const quantityInCart = (productId: string) =>
    cartState.items.find((item) => item.productId === productId)?.quantity ?? 0;

  return (
    <ul aria-label="Product List">
      {state.products.map((product) => (
        <li key={product.ec_product_id}>
          {product.ec_name}
          <button
            disabled={!cartMethods}
            onClick={() =>
              cartMethods?.updateItemQuantity({
                productId: product.ec_product_id!,
                name: product.ec_name!,
                price: product.ec_promo_price ?? product.ec_price!,
                quantity: quantityInCart(product.ec_product_id!) + 1,
              })
            }
          >
            Add to cart
          </button>
        </li>
      ))}
    </ul>
  );
}
```

A hook only works inside the provider built from an engine definition that includes its controller, with `buildProviderWithDefinition()`.
For example, the hook of a search-only controller such as `defineSearchBox()` doesn't work inside a listing provider.
See [Getting started with React commerce](./getting-started-react-commerce.md).
