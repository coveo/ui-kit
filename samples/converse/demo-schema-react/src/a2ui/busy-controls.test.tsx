import {afterEach, describe, expect, it} from 'vitest';
import {act, cleanup, fireEvent, screen, waitFor, within} from '@testing-library/react';
import {mountSurface} from './mount-surface.harness.js';

afterEach(cleanup);

/** A node whose props are bound to `/state/<id>/<prop>`, and the writes that resolve them. */
function boundNode(id: string, component: string, state: Record<string, unknown>) {
  return {
    node: {
      id,
      component,
      ...Object.fromEntries(
        Object.keys(state).map((key) => [key, {'@path': `/state/${id}/${key}`}])
      ),
    },
    dataModel: Object.entries(state).map(([key, value]) => ({path: `/state/${id}/${key}`, value})),
  };
}

const NODES = [
  boundNode('sort', 'Sort', {
    availableSorts: [{sortCriteria: 'relevance'}],
    appliedSort: {sortCriteria: 'relevance'},
  }),
  boundNode('page_size', 'PageSize', {pageSize: 24}),
  boundNode('pagination', 'Pagination', {page: 1, pageSize: 12, totalEntries: 36, totalPages: 3}),
  boundNode('summary', 'QuerySummary', {
    query: 'Water Sports',
    firstIndex: 1,
    lastIndex: 12,
    totalEntries: 43,
    correction: {originalQuery: 'swim gear', cause: 'trigger', canOverride: true},
  }),
  boundNode('brand', 'RegularFacet', {
    field: 'ec_brand',
    displayName: 'Brand',
    hasActiveValues: true,
    canShowMoreValues: true,
    canShowLessValues: true,
    values: [{value: 'Billabong', numberOfResults: 4, state: 'selected'}],
    facetSearch: {query: '', canShowMoreResults: false, results: []},
  }),
  boundNode('color', 'RegularFacet', {
    field: 'ec_color',
    displayName: 'Color',
    hasActiveValues: false,
    canShowMoreValues: false,
    canShowLessValues: false,
    values: [],
    facetSearch: {
      query: 'bl',
      canShowMoreResults: true,
      results: [{value: 'Blue', numberOfResults: 3}],
    },
  }),
  boundNode('category', 'CategoryFacet', {
    field: 'ec_category',
    displayName: 'Category',
    canShowMoreValues: true,
    canShowLessValues: true,
    values: {
      ancestry: [
        {path: ['Sporting Goods'], value: 'Sporting Goods', numberOfResults: 8},
        {path: ['Sporting Goods', 'Water Sports'], value: 'Water Sports', numberOfResults: 6},
      ],
      selected: {
        path: ['Sporting Goods', 'Water Sports'],
        value: 'Water Sports',
        numberOfResults: 6,
      },
      children: [
        {path: ['Sporting Goods', 'Water Sports', 'Surf'], value: 'Surf', numberOfResults: 4},
      ],
    },
    facetSearch: {query: '', canShowMoreResults: false, results: []},
  }),
  boundNode('department', 'CategoryFacet', {
    field: 'ec_department',
    displayName: 'Department',
    canShowMoreValues: false,
    canShowLessValues: false,
    values: {ancestry: [], children: []},
    facetSearch: {
      query: 'ki',
      canShowMoreResults: true,
      results: [{path: ['Kitchen'], value: 'Kitchen', numberOfResults: 2}],
    },
  }),
  boundNode('price', 'NumericFacet', {
    field: 'ec_price',
    displayName: 'Price',
    hasActiveValues: true,
    canShowMoreValues: false,
    canShowLessValues: false,
    customRange: null,
    values: [{start: 0, end: 100, numberOfResults: 5, state: 'selected'}],
  }),
  boundNode('breadbox', 'Breadbox', {
    facets: [
      {
        facetId: 'brand',
        field: 'ec_brand',
        displayName: 'Brand',
        type: 'regular',
        values: [{value: 'Billabong', state: 'selected'}],
      },
    ],
  }),
  boundNode('next_actions', 'NextActionsBar', {
    suggestedActions: [{text: 'Compare these', type: 'followup'}],
  }),
];

const facet = (field: string) => within(screen.getByTestId(`facet-${field}`));
const button = (name: string) => screen.getByRole('button', {name});

/** Each family of controls that sends an action the session withholds while it is busy. */
const FAMILIES: Array<[string, () => HTMLElement[]]> = [
  [
    'sort and page size',
    () => [
      screen.getByRole('combobox', {name: 'Sort by:'}),
      screen.getByRole('combobox', {name: 'Products per page:'}),
    ],
  ],
  ['pagination', () => [button('Previous page'), button('Page 2'), button('Next page')]],
  ['query correction', () => [button('swim gear')]],
  [
    'regular facet',
    () => [
      screen.getByTestId('facet-value-Billabong'),
      button('Clear Brand selections'),
      screen.getByTestId('facet-show-more-ec_brand'),
      screen.getByTestId('facet-show-less-ec_brand'),
    ],
  ],
  [
    'facet search result',
    () => [
      screen.getByTestId('facet-search-result-Blue'),
      screen.getByTestId('facet-search-show-more-ec_color'),
    ],
  ],
  [
    'category facet',
    () => [
      facet('ec_category').getByRole('button', {name: 'All Categories'}),
      facet('ec_category').getByRole('button', {name: 'Sporting Goods'}),
      facet('ec_category').getByRole('button', {name: /Surf/}),
      screen.getByTestId('facet-show-more-ec_category'),
      screen.getByTestId('facet-show-less-ec_category'),
    ],
  ],
  [
    'category facet search result',
    () => [
      screen.getByTestId('facet-search-result-Kitchen'),
      screen.getByTestId('facet-search-show-more-ec_department'),
    ],
  ],
  [
    'numeric facet',
    () => [
      ...facet('ec_price').getAllByRole('button', {name: /Clear|100/}),
      facet('ec_price').getByRole('button', {name: 'Apply'}),
    ],
  ],
  ['breadbox', () => [button('Remove filter on Brand: Billabong'), button('Clear all filters')]],
  ['next actions', () => [button('Compare these')]],
];

/** Types in the brand facet's search field, and holds the search in flight until `answer`. */
async function startFacetSearch() {
  let answer: () => void = () => undefined;
  const {actions} = mountSurface({
    component: {component: 'LayoutStack', children: NODES.map(({node}) => node.id)},
    children: NODES.map(({node}) => node),
    dataModel: NODES.flatMap(({dataModel}) => dataModel),
    dispatchGate: () =>
      new Promise<void>((resolve) => {
        answer = resolve;
      }),
  });
  const searchInput = await screen.findByTestId('facet-search-input-ec_brand');
  fireEvent.change(searchInput, {target: {value: 'bil'}});
  await waitFor(() => expect(actions.at(-1)).toMatchObject({name: 'search'}));
  return {answer: () => act(async () => answer())};
}

const disabled = (controls: HTMLElement[]) =>
  controls.map((control) => control.matches(':disabled'));

describe('Surface controls while a request holds the session', () => {
  it.each(FAMILIES)(
    'disables the %s controls while a facet search is in flight, and enables them after',
    async (_family, controls) => {
      const search = await startFacetSearch();
      expect(disabled(controls())).toEqual(controls().map(() => true));

      await search.answer();

      expect(disabled(controls())).toEqual(controls().map(() => false));
    }
  );

  it('keeps the facet search fields usable while a facet search is in flight', async () => {
    await startFacetSearch();

    expect(
      disabled([
        screen.getByTestId('facet-search-input-ec_brand'),
        screen.getByTestId('facet-search-input-ec_color'),
        button('Clear Color search'),
        facet('ec_price').getByRole('spinbutton', {name: 'Min'}),
      ])
    ).toEqual([false, false, false, false]);
  });
});
