import {describe, expect, it} from 'vitest';
import {createConverseCatalog, CONVERSE_CATALOG_ID} from './components.js';
import {
  ProductCarouselSchema,
  ProductCarouselPropsSchema,
  ProductSchema,
  ProductSummarySchema,
  ProductResearchCardSchema,
  ComparisonTableSchema,
  LayoutStackSchema,
  QuerySummarySchema,
  PageSizeSchema,
  BreadboxSchema,
} from '@coveo/converse-schema/zod3';

const EXPECTED_COMPONENTS = [
  'ProductCarousel',
  'NextActionsBar',
  'BundleDisplay',
  'ComparisonTable',
  'ProductList',
  'ProductSummary',
  'ProductResearchCard',
  'Pagination',
  'Sort',
  'RegularFacet',
  'NumericFacet',
  'CategoryFacet',
  'FacetManager',
  'CommerceSearch',
  'LayoutStack',
  'QuerySummary',
  'PageSize',
  'Breadbox',
  'SessionShell',
  'SearchBox',
  'QuerySuggestions',
  'InstantProducts',
  'ProgressBlock',
] as const;

describe('createConverseCatalog (catalog build smoke)', () => {
  it('builds without throwing', () => {
    expect(() => createConverseCatalog()).not.toThrow();
  });

  it('registers every Converse component in the built catalog', () => {
    const {components} = createConverseCatalog();
    for (const name of EXPECTED_COMPONENTS) {
      expect(components.has(name), `missing ${name}`).toBe(true);
    }
  });

  it('registers the catalog under the catalog ID of the schema version', () => {
    expect(createConverseCatalog().id).toBe(CONVERSE_CATALOG_ID);
    expect(CONVERSE_CATALOG_ID).toMatch(
      /^https:\/\/schema\.converse\.coveo\.com\/a2-ui\/v[^/]+\/catalog\.json$/
    );
  });
});

describe('dynamic props schemas resolve {"@path"} bindings', () => {
  it('accepts a {"@path"} binding on a bindable prop', () => {
    // The catalog feeds the DYNAMIC XxxPropsSchema, whose bindable fields admit a
    // {'@path'} Data_Binding object so the renderer resolves it against the data model.
    expect(
      ProductCarouselPropsSchema.safeParse({
        heading: {'@path': '/state/carousel/heading'},
        products: {'@path': '/state/carousel/products'},
      }).success
    ).toBe(true);
  });
});

describe('component state contracts', () => {
  it('validates generated Product values against their JSON Schema constraints', () => {
    expect(
      ProductSchema.safeParse({
        permanentid: 'p1',
        analyticsRef: '',
        ec_name: 'Trail shoes',
        ec_rating: null,
        additionalFields: {},
        children: [
          {permanentid: 'p1', analyticsRef: '', ec_name: 'Trail shoes', additionalFields: {}},
          {permanentid: 'p1-blue', analyticsRef: '', ec_name: 'Trail shoes', additionalFields: {}},
        ],
      }).success
    ).toBe(true);
    expect(
      ProductSchema.safeParse({
        permanentid: 'p1',
        analyticsRef: '',
        ec_name: 'Trail shoes',
        ec_rating: -1,
        additionalFields: {},
      }).success
    ).toBe(false);
  });

  it('validates product-carousel state via the generated component schema', () => {
    expect(
      ProductCarouselSchema.shape.state.safeParse({
        heading: 'Trail shoes',
        products: [
          {permanentid: 'p1', analyticsRef: '', ec_name: 'Trail shoes', additionalFields: {}},
        ],
      }).success
    ).toBe(true);
  });

  it('validates product-summary state (product may be null)', () => {
    expect(
      ProductSummarySchema.shape.state.safeParse({
        categoryLabel: 'Surfboard',
        product: {permanentid: 'p1', analyticsRef: '', ec_name: 'Board', additionalFields: {}},
      }).success
    ).toBe(true);
    expect(
      ProductSummarySchema.shape.state.safeParse({categoryLabel: 'Surfboard', product: null})
        .success
    ).toBe(true);
  });

  it('validates product-research-card state with a product, summary and non-empty bullets', () => {
    const validState = {
      product: {permanentid: 'p1', analyticsRef: '', ec_name: 'Board', additionalFields: {}},
      summary: 'A short research summary.',
      bullets: ['Durable epoxy shell.'],
    };
    const stateSchema = ProductResearchCardSchema.shape.state;
    expect(stateSchema.safeParse(validState).success).toBe(true);
    expect(stateSchema.safeParse({...validState, bullets: []}).success).toBe(false);
    expect(stateSchema.safeParse({...validState, bullets: ['']}).success).toBe(false);
    expect(stateSchema.safeParse({...validState, summary: ''}).success).toBe(false);
    expect(stateSchema.parse({...validState, heading: 'Extra'})).toEqual(validState);
  });

  it('validates comparison-table state with heading, summary, products and attributes', () => {
    expect(
      ComparisonTableSchema.shape.state.safeParse({
        heading: 'Comparison',
        summary: 'A short summary.',
        products: [{productId: 'p1', name: 'Board', values: {brand: 'Acme'}}],
        attributes: [{key: 'brand', label: 'Brand'}],
      }).success
    ).toBe(true);
    expect(
      ComparisonTableSchema.shape.state.safeParse({
        heading: 'Comparison',
        summary: 'A short summary.',
        attributes: [],
      }).success
    ).toBe(false);
  });

  it('validates the layout-stack empty state contract', () => {
    expect(LayoutStackSchema.shape.state.safeParse({}).success).toBe(true);
    expect(LayoutStackSchema.shape.state.parse({direction: 'row'})).toEqual({});
  });

  it('validates the query-summary aggregate state contract', () => {
    expect(
      QuerySummarySchema.shape.state.safeParse({
        query: 'Water Sports',
        firstIndex: 1,
        lastIndex: 12,
        totalEntries: 43,
      }).success
    ).toBe(true);
    expect(QuerySummarySchema.shape.state.safeParse({query: 'x'}).success).toBe(false);
  });

  it('validates the page-size state and setPageSize action payload', () => {
    expect(PageSizeSchema.shape.state.safeParse({pageSize: 24}).success).toBe(true);
    expect(
      PageSizeSchema.shape.actions
        .unwrap()
        .shape.setPageSize.shape.payload.safeParse({pageSize: 48}).success
    ).toBe(true);
  });

  it('validates the breadbox state', () => {
    expect(
      BreadboxSchema.shape.state.safeParse({
        facets: [
          {
            facetId: 'regular_facet_1',
            field: 'ec_brand',
            displayName: 'Brand',
            type: 'regular',
            values: [{value: 'Aqua Marina', state: 'selected'}],
          },
        ],
      }).success
    ).toBe(true);
    expect(
      BreadboxSchema.shape.state.safeParse({
        facets: [{facetId: 'regular_facet_1', type: 'regular', values: []}],
      }).success
    ).toBe(false);
  });
});
