import {
  type CommerceEngineDefinitionOptions,
  defineFacetGenerator,
  defineInstantProducts,
  definePagination,
  defineProductList,
  defineSearchBox,
  defineSort,
  defineSummary,
  getSampleCommerceEngineConfiguration,
} from '@coveo/headless-ssr/commerce';

export const engineConfig = {
  configuration: await getSampleCommerceEngineConfiguration(),
  // Every engine definition also builds the `cart`, `context` and `parameterManager` controllers,
  // from the cart, the context and the search parameters passed to `fetchStaticState()` (see
  // `server.ts`).
  controllers: {
    // The search box surfaces query suggestions as the user types. The
    // `highlightOptions` wrap the part of each suggestion that matches the
    // typed query in `<strong>` tags (see `components/Search.ts`).
    searchBox: defineSearchBox({
      options: {
        highlightOptions: {
          exactMatchDelimiters: {open: '<strong>', close: '</strong>'},
        },
      },
    }),
    // Instant products preview the best matches for the current query (or the
    // highlighted suggestion) inside the search box dropdown. Only the search
    // page uses them, since that is where the search box is hydrated.
    instantProducts: defineInstantProducts(),
    summary: defineSummary(),
    productList: defineProductList(),
    facetGenerator: defineFacetGenerator(),
    sort: defineSort(),
    pagination: definePagination({options: {pageSize: 12}}),
  },
} satisfies CommerceEngineDefinitionOptions;
