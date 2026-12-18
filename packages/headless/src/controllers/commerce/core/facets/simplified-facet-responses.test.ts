import {PlatformClient, type PlatformClientCallOptions} from '../../../../api/platform-client.js';
import {
  buildCommerceEngine,
  type CommerceEngine,
} from '../../../../app/commerce-engine/commerce-engine.js';
import {buildSampleCommerceEngineConfiguration} from '../../../../app/commerce-engine/commerce-engine-configuration.js';
import type {FacetType} from '../../../../features/commerce/facets/facet-set/interfaces/common.js';
import type {
  AnyFacetRequest,
  CategoryFacetValueRequest,
} from '../../../../features/commerce/facets/facet-set/interfaces/request.js';
import type {
  CategoryFacetResponse,
  CategoryFacetValue,
  NumericFacetResponse,
  RegularFacetResponse,
} from '../../../../features/commerce/facets/facet-set/interfaces/response.js';
import type {FacetValueState} from '../../../../features/facets/facet-api/value.js';
import type {FacetValueRequest} from '../../../../features/facets/facet-set/interfaces/request.js';
import type {NumericRangeRequest} from '../../../../features/facets/range-facets/numeric-facet-set/interfaces/request.js';
import {testSampleCredentials} from '../../../../test/sample-credentials.js';
import {buildProductListing} from '../../product-listing/headless-product-listing.js';
import {buildSearch} from '../../search/headless-search.js';
import type {
  FacetGenerator,
  MappedGeneratedFacetController,
} from './generator/headless-commerce-facet-generator.js';

// "Simplified" is the facet response shape of the Commerce API once it removes the legacy facet
// properties (CCRE-4366 and CCRE-4367). "Current" is the shape it returns today.
type ResponseShape = 'current' | 'simplified';

// Today's responses also carry these properties, which the response types no longer declare.
type CurrentNumericFacetResponse = NumericFacetResponse & {domain: {increment: number}};
type CurrentCategoryFacetResponse = CategoryFacetResponse & {delimitingCharacter: string};

const BRANDS = ['Aqua', 'Bolt', 'Coral', 'Drift', 'Echo', 'Flux'];
const PRICE_RANGES = [
  {start: 0, end: 50},
  {start: 50, end: 100},
  {start: 100, end: 200},
];
const CATEGORY_CHILDREN: Record<string, string[]> = {
  '': ['Accessories', 'Shoes', 'Surf'],
  Accessories: ['Bags', 'Belts', 'Hats', 'Scarves', 'Watches'],
  'Accessories>Bags': ['Backpacks', 'Totes'],
  Shoes: ['Boots', 'Sandals'],
  Surf: ['Boards', 'Wetsuits'],
};
const CONFIGURED_NUMBER_OF_VALUES = 4;

function omit<T extends object, K extends keyof T>(object: T, ...keys: K[]): Omit<T, K> {
  return Object.fromEntries(
    Object.entries(object).filter(([key]) => !keys.includes(key as K))
  ) as Omit<T, K>;
}

function selectedValues(request: AnyFacetRequest | undefined) {
  return (request?.values ?? []).filter((value) => value.state === 'selected');
}

function buildBrandFacet(request: AnyFacetRequest | undefined): RegularFacetResponse {
  const numberOfValues = request?.numberOfValues ?? CONFIGURED_NUMBER_OF_VALUES;
  const selected = (selectedValues(request) as FacetValueRequest[]).map(({value}) => value);
  const brands = BRANDS.filter(
    (brand, index) => index < numberOfValues || selected.includes(brand)
  );
  return {
    facetId: 'ec_brand',
    field: 'ec_brand',
    displayName: 'Brand',
    type: 'regular',
    isFieldExpanded: request?.isFieldExpanded ?? false,
    fromAutoSelect: false,
    moreValuesAvailable: brands.length < BRANDS.length,
    numberOfValues,
    values: brands.map((value) => ({
      value,
      state: selected.includes(value) ? 'selected' : 'idle',
      numberOfResults: 10,
    })),
  };
}

function buildPriceFacet(request: AnyFacetRequest | undefined): CurrentNumericFacetResponse {
  const selected = selectedValues(request) as NumericRangeRequest[];
  return {
    facetId: 'ec_price',
    field: 'ec_price',
    displayName: 'Price',
    type: 'numericalRange',
    isFieldExpanded: false,
    fromAutoSelect: false,
    moreValuesAvailable: false,
    numberOfValues: request?.numberOfValues ?? CONFIGURED_NUMBER_OF_VALUES,
    interval: 'even',
    domain: {min: 0, max: 200, increment: 10},
    values: PRICE_RANGES.map(({start, end}) => ({
      start,
      end,
      endInclusive: false,
      state: selected.some((range) => range.start === start && range.end === end)
        ? 'selected'
        : 'idle',
      numberOfResults: 10,
    })),
  };
}

function buildCategoryValue(
  path: string[],
  state: FacetValueState,
  children: CategoryFacetValue[],
  moreValuesAvailable: boolean
): CategoryFacetValue {
  return {
    value: path[path.length - 1],
    path,
    state,
    numberOfResults: 10,
    isLeafValue: !CATEGORY_CHILDREN[path.join('>')],
    children,
    moreValuesAvailable,
  };
}

function buildChildValues(parentPath: string[], numberOfValues: number) {
  const names = CATEGORY_CHILDREN[parentPath.join('>')] ?? [];
  return {
    values: names
      .slice(0, numberOfValues)
      .map((name) => buildCategoryValue([...parentPath, name], 'idle', [], false)),
    moreValuesAvailable: names.length > numberOfValues,
  };
}

function findSelectedPath(
  values: CategoryFacetValueRequest[],
  parentPath: string[] = []
): string[] {
  for (const value of values) {
    const path = [...parentPath, value.value];
    if (value.state === 'selected') {
      return path;
    }
    const selectedPath = findSelectedPath(value.children, path);
    if (selectedPath.length) {
      return selectedPath;
    }
  }
  return [];
}

function buildCategoryFacet(request: AnyFacetRequest | undefined): CurrentCategoryFacetResponse {
  const numberOfValues = request?.numberOfValues ?? CONFIGURED_NUMBER_OF_VALUES;
  const selectedPath = findSelectedPath((request?.values ?? []) as CategoryFacetValueRequest[]);
  const facet = {
    facetId: 'ec_category',
    field: 'ec_category',
    displayName: 'Category',
    type: 'hierarchical' as const,
    isFieldExpanded: request?.isFieldExpanded ?? false,
    fromAutoSelect: false,
    delimitingCharacter: '|',
    numberOfValues,
  };

  if (!selectedPath.length) {
    return {...facet, ...buildChildValues([], numberOfValues)};
  }

  const children = buildChildValues(selectedPath, numberOfValues);
  let value = buildCategoryValue(
    selectedPath,
    'selected',
    children.values,
    children.moreValuesAvailable
  );
  for (let depth = selectedPath.length - 1; depth > 0; depth--) {
    value = buildCategoryValue(selectedPath.slice(0, depth), 'idle', [value], false);
  }
  return {...facet, moreValuesAvailable: false, values: [value]};
}

const hasSelectedValue = (value: CategoryFacetValue): boolean =>
  value.state === 'selected' || value.children.some(hasSelectedValue);

function keepMoreValuesAvailableOnSelectedValue(value: CategoryFacetValue): CategoryFacetValue {
  return {
    ...value,
    moreValuesAvailable: value.state === 'selected' ? value.moreValuesAvailable : null,
    children: value.children.map(keepMoreValuesAvailableOnSelectedValue),
  };
}

function simplify(
  facet: RegularFacetResponse | CurrentNumericFacetResponse | CurrentCategoryFacetResponse
) {
  const legacyProperties = ['facetId', 'isFieldExpanded', 'fromAutoSelect'] as const;
  switch (facet.type) {
    case 'numericalRange':
      return {
        ...omit(facet, ...legacyProperties, 'numberOfValues', 'moreValuesAvailable'),
        domain: {min: facet.domain!.min, max: facet.domain!.max},
      };
    case 'hierarchical':
      return {
        ...omit(facet, ...legacyProperties, 'delimitingCharacter'),
        moreValuesAvailable: facet.values.some(hasSelectedValue) ? null : facet.moreValuesAvailable,
        values: facet.values.map(keepMoreValuesAvailableOnSelectedValue),
      };
    default:
      return omit(facet, ...legacyProperties);
  }
}

function respond({url, requestParams}: PlatformClientCallOptions, shape: ResponseShape) {
  if (url.includes('/facet?')) {
    return requestParams.field === 'ec_category'
      ? {
          moreValuesAvailable: false,
          values: [
            {
              displayValue: 'Backpacks',
              rawValue: 'Backpacks',
              count: 10,
              path: ['Accessories', 'Bags'],
            },
          ],
        }
      : {
          moreValuesAvailable: false,
          values: [{displayValue: 'Flux', rawValue: 'Flux', count: 10}],
        };
  }

  const requests = new Map(
    ((requestParams.facets ?? []) as AnyFacetRequest[]).map((request) => [request.field, request])
  );
  const facets = [
    buildBrandFacet(requests.get('ec_brand')),
    buildPriceFacet(requests.get('ec_price')),
    buildCategoryFacet(requests.get('ec_category')),
  ];
  return {
    responseId: 'some-response-id',
    products: [],
    results: [],
    triggers: [],
    sort: {
      appliedSort: {sortCriteria: 'relevance'},
      availableSorts: [{sortCriteria: 'relevance'}],
    },
    pagination: {
      page: 0,
      perPage: 48,
      totalEntries: 0,
      totalPages: 0,
      totalProducts: 0,
      totalSpotlightContent: 0,
    },
    facets: shape === 'simplified' ? facets.map(simplify) : facets,
  };
}

interface Solution {
  facetGenerator(): FacetGenerator;
  restoreFromUrl(fragment: string): void;
  executeFirstRequest(): void;
  isLoading(): boolean;
}

const solutions = [
  {
    name: 'search',
    build(engine: CommerceEngine): Solution {
      const search = buildSearch(engine);
      return {
        facetGenerator: () => search.facetGenerator(),
        restoreFromUrl: (fragment) => {
          search.urlManager({initialState: {fragment}});
        },
        executeFirstRequest: () => search.executeFirstSearch(),
        isLoading: () => search.summary().state.isLoading,
      };
    },
  },
  {
    name: 'product listing',
    build(engine: CommerceEngine): Solution {
      const listing = buildProductListing(engine);
      return {
        facetGenerator: () => listing.facetGenerator(),
        restoreFromUrl: (fragment) => {
          listing.urlManager({initialState: {fragment}});
        },
        executeFirstRequest: () => listing.executeFirstRequest(),
        isLoading: () => listing.summary().state.isLoading,
      };
    },
  },
];

interface FlowContext {
  facet<T extends FacetType>(type: T): MappedGeneratedFacetController[T];
  settle(): Promise<void>;
  snapshot(): void;
}

interface Flow {
  name: string;
  fragment?: string;
  run(context: FlowContext): Promise<void>;
}

type ComparableCategoryValue = Omit<CategoryFacetValue, 'moreValuesAvailable' | 'children'> & {
  children: ComparableCategoryValue[];
};

// The simplified responses set `moreValuesAvailable` only on the selected category value, which
// is the change customers see in the values. Everything the controllers derive must stay the same.
function withoutMoreValuesAvailable(value: CategoryFacetValue): ComparableCategoryValue {
  return {
    ...omit(value, 'moreValuesAvailable', 'children'),
    children: value.children.map(withoutMoreValuesAvailable),
  };
}

function snapshotFacets(generator: FacetGenerator) {
  return generator.facets.map((facet) => {
    if (facet.type !== 'hierarchical') {
      return facet.state;
    }
    const {state} = facet;
    return {
      ...state,
      values: state.values.map(withoutMoreValuesAvailable),
      activeValue: state.activeValue && withoutMoreValuesAvailable(state.activeValue),
      selectedValueAncestry: state.selectedValueAncestry?.map(withoutMoreValuesAvailable),
    };
  });
}

async function runFlow(
  build: (engine: CommerceEngine) => Solution,
  shape: ResponseShape,
  {fragment, run}: Flow
) {
  const platformCall = vi
    .spyOn(PlatformClient, 'call')
    .mockImplementation(
      async (options) =>
        ({ok: true, json: async () => respond(options, shape)}) as unknown as Response
    );
  const configuration = buildSampleCommerceEngineConfiguration(testSampleCredentials);
  const solution = build(
    buildCommerceEngine({
      configuration: {...configuration, analytics: {...configuration.analytics, enabled: false}},
      loggerOptions: {level: 'silent'},
    })
  );
  const snapshots: ReturnType<typeof snapshotFacets>[] = [];
  const context: FlowContext = {
    facet: (type) => solution.facetGenerator().facets.find((facet) => facet.type === type) as never,
    settle: async () => {
      await vi.waitFor(() => expect(solution.isLoading()).toBe(false));
    },
    snapshot: () => {
      snapshots.push(snapshotFacets(solution.facetGenerator()));
    },
  };

  if (fragment) {
    solution.restoreFromUrl(fragment);
  }
  solution.executeFirstRequest();
  await context.settle();
  context.snapshot();
  await run(context);

  platformCall.mockRestore();
  return snapshots;
}

const valueNames = (values: {value: string}[]) => values.map(({value}) => value);

const flows: Flow[] = [
  {
    name: 'a first request',
    async run({facet}) {
      expect(facet('regular').state).toMatchObject({canShowMoreValues: true, facetId: 'ec_brand'});
      expect(facet('numericalRange').state.canShowLessValues).toBe(false);
      expect(valueNames(facet('hierarchical').state.values)).toEqual([
        'Accessories',
        'Shoes',
        'Surf',
      ]);
    },
  },
  {
    name: 'a shared link',
    fragment: 'cf-ec_category=Accessories,Bags&f-ec_brand=Bolt&nf-ec_price=50..100',
    async run({facet}) {
      expect(facet('hierarchical').state.activeValue?.path).toEqual(['Accessories', 'Bags']);
      expect(facet('regular').state.values.find(({state}) => state === 'selected')?.value).toBe(
        'Bolt'
      );
      expect(
        facet('numericalRange').state.values.filter(({state}) => state === 'selected')
      ).toMatchObject([{start: 50, end: 100}]);
    },
  },
  {
    name: 'show more and show less',
    async run({facet, settle, snapshot}) {
      facet('regular').showMoreValues();
      await settle();
      snapshot();
      expect(facet('regular').state).toMatchObject({
        canShowMoreValues: false,
        canShowLessValues: true,
      });

      facet('regular').showLessValues();
      await settle();
      snapshot();
      expect(facet('regular').state.values).toHaveLength(CONFIGURED_NUMBER_OF_VALUES);

      const category = facet('hierarchical');
      category.toggleSelect(category.state.values[0]);
      await settle();
      snapshot();
      expect(facet('hierarchical').state).toMatchObject({
        activeValue: {value: 'Accessories'},
        canShowMoreValues: true,
        canShowLessValues: false,
      });

      facet('hierarchical').showMoreValues();
      await settle();
      snapshot();
      expect(facet('hierarchical').state).toMatchObject({
        canShowMoreValues: false,
        canShowLessValues: true,
      });

      facet('hierarchical').showLessValues();
      await settle();
      snapshot();
      expect(facet('hierarchical').state.activeValue?.children).toHaveLength(
        CONFIGURED_NUMBER_OF_VALUES
      );
      expect(facet('numericalRange').state.canShowLessValues).toBe(false);
    },
  },
  {
    name: 'facet search picks',
    async run({facet, settle, snapshot}) {
      facet('regular').facetSearch.updateText('flux');
      facet('regular').facetSearch.search();
      await vi.waitFor(() => expect(facet('regular').state.facetSearch.values).toHaveLength(1));
      facet('regular').facetSearch.select(facet('regular').state.facetSearch.values[0]);
      await settle();
      snapshot();
      expect(facet('regular').state.values.find(({state}) => state === 'selected')?.value).toBe(
        'Flux'
      );

      facet('hierarchical').facetSearch.updateText('back');
      facet('hierarchical').facetSearch.search();
      await vi.waitFor(() =>
        expect(facet('hierarchical').state.facetSearch.values).toHaveLength(1)
      );
      facet('hierarchical').facetSearch.select(facet('hierarchical').state.facetSearch.values[0]);
      await settle();
      snapshot();
      expect(facet('hierarchical').state.activeValue?.path).toEqual([
        'Accessories',
        'Bags',
        'Backpacks',
      ]);
    },
  },
];

describe('commerce facets with simplified facet responses', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe.each(solutions)('$name', ({build}) => {
    it.each(flows)('give the same facet states as today after $name', async (flow) => {
      const current = await runFlow(build, 'current', flow);
      const simplified = await runFlow(build, 'simplified', flow);

      expect(simplified).toEqual(current);
    });
  });
});
