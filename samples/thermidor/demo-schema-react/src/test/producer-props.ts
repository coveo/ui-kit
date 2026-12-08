import * as schemas from '@coveo/thermidor-schema/zod3';

interface ZodLike {
  _def?: {innerType?: ZodLike};
  shape?: Record<string, ZodLike>;
}

const unwrap = (schema: ZodLike | undefined): ZodLike | undefined => {
  let current = schema;
  while (current?._def?.innerType) {
    current = current._def.innerType;
  }
  return current;
};

/**
 * The standard A2-UI props Agent Gateway writes for a component's action contract, as the schema's
 * `XxxPropsSchema` declares them: an Action per contract action, under its name, with each payload
 * field bound to `/input/<id>/<field>` (or `/state/<id>/<field>` when the state holds it), and an
 * `input<Field>` binding per other payload field.
 */
export function producerProps(component: string, id: string): Record<string, unknown> {
  const contract = (schemas as Record<string, unknown>)[`${component}ActionsSchema`] as
    | ZodLike
    | undefined;
  const propsSchema = (schemas as Record<string, unknown>)[`${component}PropsSchema`] as
    | ZodLike
    | undefined;
  const actionNames = new Set(Object.keys(unwrap(contract)?.shape ?? {}));
  // A payload field the component's state holds is a bound state prop of the same name.
  const stateField = (field: string) =>
    Object.hasOwn(unwrap(propsSchema)?.shape ?? {}, field) && !actionNames.has(field);
  const props: Record<string, unknown> = {};
  const inputs: Record<string, unknown> = {};
  for (const [name, envelope] of Object.entries(unwrap(contract)?.shape ?? {})) {
    const fields = Object.keys(unwrap(unwrap(envelope)?.shape?.['payload'])?.shape ?? {});
    const context: Record<string, unknown> = {};
    for (const field of fields) {
      if (stateField(field)) {
        context[field] = {'@path': `/state/${id}/${field}`};
        continue;
      }
      const binding = {'@path': `/input/${id}/${field}`};
      context[field] = binding;
      inputs[`input${field.charAt(0).toUpperCase()}${field.slice(1)}`] = binding;
    }
    props[name] = {event: {name, context}};
  }
  return {...props, ...inputs};
}

/**
 * A component that lists its items as row components, as Agent Gateway writes it: the row component
 * and its id suffix, the template lists (`prop -> state list`), the row props, each bound to the
 * item's field of the same name, and each row action's payload fields, read from the item when they
 * are props and from the row's input otherwise.
 */
interface RowKind {
  component: string;
  suffix: string;
  lists: Record<string, string>;
  props: string[];
  actions: Record<string, string[]>;
  /** Action fields read from the item at another relative path (a breadbox chip's `filter/<field>`). */
  itemPaths?: Record<string, string>;
}

const DESELECT_FIELDS = ['facetId', 'type', 'value', 'start', 'end', 'path'];

const RANGE_ROW: RowKind = {
  component: 'RangeFacetValue',
  suffix: '_range_row',
  lists: {valueRows: 'values'},
  props: ['start', 'end', 'numberOfResults', 'selection'],
  actions: {toggleSelect: ['start', 'end'], toggleSingleSelect: ['start', 'end']},
};

const ROW_LISTS: Record<string, RowKind | RowKind[]> = {
  Breadbox: {
    component: 'BreadboxValue',
    suffix: '_value_row',
    lists: {valueRows: 'values'},
    props: ['field', 'displayName', 'filter'],
    actions: {deselect: DESELECT_FIELDS},
    itemPaths: Object.fromEntries(DESELECT_FIELDS.map((field) => [field, `filter/${field}`])),
  },
  NextActionsBar: {
    component: 'SuggestedAction',
    suffix: '_action_row',
    lists: {actionRows: 'suggestedActions'},
    props: ['text', 'type', 'optionId'],
    actions: {selectAction: ['text', 'type'], selectSearchOption: ['optionId', 'text']},
  },
  QuerySuggestions: [
    {
      component: 'RecentQuery',
      suffix: '_recent_row',
      lists: {recentQueryRows: 'recentQueries'},
      props: ['query'],
      actions: {removeRecentQuery: ['query']},
    },
    {
      component: 'QueryCompletion',
      suffix: '_completion_row',
      lists: {completionRows: 'completions'},
      props: ['expression', 'score'],
      actions: {},
    },
  ],
  RegularFacet: {
    component: 'FacetValue',
    suffix: '_value_row',
    lists: {valueRows: 'values', searchResultRows: 'facetSearch/results'},
    props: ['value', 'numberOfResults', 'selection'],
    actions: {toggleSelect: ['value'], toggleSingleSelect: ['value']},
  },
  NumericFacet: RANGE_ROW,
  DateFacet: RANGE_ROW,
  CategoryFacet: {
    component: 'CategoryFacetValue',
    suffix: '_category_row',
    lists: {
      ancestryRows: 'values/ancestry',
      childRows: 'values/children',
      searchResultRows: 'facetSearch/results',
    },
    props: ['path', 'value', 'numberOfResults'],
    actions: {selectPath: ['path']},
  },
  ProductList: {
    component: 'ProductCard',
    suffix: '_card_row',
    lists: {productRows: 'cards'},
    props: [
      'productId',
      'name',
      'brand',
      'listPrice',
      'promoPrice',
      'images',
      'clickUri',
      'badgePlacements',
      'children',
      'totalNumberOfChildren',
    ],
    actions: {
      productClick: ['productId', 'name', 'price', 'position'],
      updateCart: ['productId', 'name', 'price', 'quantity', 'operation'],
    },
  },
};

/**
 * The template child lists and the row node Agent Gateway writes for a component that lists its
 * items as row components: each list names the row node over a view-shaped state list, and the row
 * binds each prop, and each Action field that is a prop, to the item's field of the same name
 * (`{"@path": "value"}`), and the other Action fields to its input.
 */
export function producerRows(
  component: string,
  id: string
): {props: Record<string, unknown>; nodes: Array<Record<string, unknown>>} {
  const kinds = ROW_LISTS[component];
  const all = (kinds === undefined ? [] : Array.isArray(kinds) ? kinds : [kinds]).map((rows) =>
    producerRow(rows, id)
  );
  return {
    props: Object.assign({}, ...all.map(({props}) => props)),
    nodes: all.flatMap(({nodes}) => nodes),
  };
}

function producerRow(
  rows: RowKind,
  id: string
): {props: Record<string, unknown>; nodes: Array<Record<string, unknown>>} {
  const rowId = `${id}${rows.suffix}`;
  const props = Object.fromEntries(
    Object.entries(rows.lists).map(([prop, list]) => [
      prop,
      {componentId: rowId, path: `/state/${id}/${list}`},
    ])
  );
  const row: Record<string, unknown> = {id: rowId, component: rows.component};
  for (const prop of rows.props) {
    row[prop] = {'@path': prop};
  }
  const inputs: Record<string, unknown> = {};
  for (const [action, fields] of Object.entries(rows.actions)) {
    const context: Record<string, unknown> = {};
    for (const field of fields) {
      const itemPath = rows.itemPaths?.[field];
      if (itemPath) {
        context[field] = {'@path': itemPath};
        continue;
      }
      if (rows.props.includes(field)) {
        context[field] = {'@path': field};
        continue;
      }
      const binding = {'@path': `/input/${rowId}/${field}`};
      context[field] = binding;
      inputs[`input${field.charAt(0).toUpperCase()}${field.slice(1)}`] = binding;
    }
    row[action] = {event: {name: action, context}};
  }
  return {props, nodes: [{...row, ...inputs}]};
}

/** Each ProductCard prop and the Product field Agent Gateway copies into the card's view. */
const CARD_VIEW_FIELDS: Record<string, string> = {
  productId: 'permanentid',
  name: 'ec_name',
  brand: 'ec_brand',
  listPrice: 'ec_price',
  promoPrice: 'ec_promo_price',
  images: 'ec_images',
  clickUri: 'clickUri',
  badgePlacements: 'badgePlacements',
  children: 'children',
  totalNumberOfChildren: 'totalNumberOfChildren',
};

/** The view of each product its ProductCard row draws, as Agent Gateway writes it beside `products`. */
export function productCards(products: unknown): unknown {
  if (!Array.isArray(products)) {
    return products;
  }
  return products.map((product: Record<string, unknown>) =>
    Object.fromEntries(
      Object.entries(CARD_VIEW_FIELDS)
        .filter(([, field]) => product[field] !== undefined)
        .map(([prop, field]) => [prop, product[field]])
    )
  );
}

interface BreadboxFacetLike {
  facetId: string;
  field: string;
  displayName: string;
  type: string;
  values?: Array<Record<string, unknown>>;
  path?: string[];
}

/** One chip per active value of a Breadbox's `facets`, as Agent Gateway writes its `values`. */
export function breadboxChips(facets: unknown): unknown {
  if (!Array.isArray(facets)) {
    return facets;
  }
  return (facets as BreadboxFacetLike[]).flatMap(
    ({facetId, field, displayName, type, values, path}): Array<Record<string, unknown>> =>
      type === 'hierarchical'
        ? [{field, displayName, filter: {facetId, type, path}}]
        : (values ?? []).map((value) => ({
            field,
            displayName,
            filter:
              type === 'regular'
                ? {facetId, type, value: value['value']}
                : {facetId, type, start: value['start'], end: value['end']},
          }))
  );
}

/**
 * The data-model writes Agent Gateway makes for one write of a fixture: a ProductList's `products`
 * also writes its `cards`, the view its rows draw, and a Breadbox's `facets` its `values`.
 */
export function producerWrites(
  component: string | undefined,
  path: string,
  value: unknown
): Array<{path: string; value: unknown}> {
  if (component === 'ProductList' && path.endsWith('/products')) {
    return [
      {path, value},
      {path: `${path.slice(0, -'/products'.length)}/cards`, value: productCards(value)},
    ];
  }
  if (component === 'Breadbox' && path.endsWith('/facets')) {
    return [
      {path, value},
      {path: `${path.slice(0, -'/facets'.length)}/values`, value: breadboxChips(value)},
    ];
  }
  return [{path, value}];
}
