import {describe, expect, it} from 'vitest';
import {z as z3} from 'zod/v3';
import {z as z4} from 'zod/v4';
import type {ContractsSchema} from './contracts.js';
import {parseWithoutUndeclaredAnalyticsRefs} from './analytics-ref-compat.js';
import {validateInboundOp, validateInlineDataModel} from './in-transit-validation.js';
import type {NodeIdentityRegistry} from './in-transit-validation.js';
import {statePath} from './state-path.js';

/**
 * The temporary `analyticsRef` tolerance, through `validateInboundOp` and
 * `validateInlineDataModel`, against
 * one contract that predates `analyticsRef`, built with each supported Zod
 * major: issue codes are what the tolerance reads, and each major reports them.
 */

const SURFACE_ID = 'ui-surface-1';
const PRODUCTS_ID = 'products-1';

function buildZod4Contracts(): ContractsSchema {
  const product = z4.strictObject({
    name: z4.string(),
    children: z4.array(z4.strictObject({name: z4.string()})).optional(),
  });
  return z4.discriminatedUnion('component', [
    z4.looseObject({
      component: z4.literal('ProductList'),
      state: z4
        .strictObject({
          products: z4.array(product),
          featured: z4.union([product, z4.null()]).optional(),
        })
        .optional(),
    }),
  ]) as unknown as ContractsSchema;
}

function buildZod3Contracts(): ContractsSchema {
  const product = z3
    .object({
      name: z3.string(),
      children: z3.array(z3.object({name: z3.string()}).strict()).optional(),
    })
    .strict();
  return z3.discriminatedUnion('component', [
    z3
      .object({
        component: z3.literal('ProductList'),
        state: z3
          .object({
            products: z3.array(product),
            featured: z3.union([product, z3.null()]).optional(),
          })
          .strict()
          .optional(),
      })
      .passthrough(),
  ]) as unknown as ContractsSchema;
}

const registry: NodeIdentityRegistry = new Map([
  [SURFACE_ID, new Map([[PRODUCTS_ID, 'ProductList']])],
]);

const WHOLE = statePath(PRODUCTS_ID);
const DROPPED = {kind: 'drop', reason: 'invalid-value'};

describe.each([
  ['zod 4', buildZod4Contracts],
  ['zod 3', buildZod3Contracts],
])('an undeclared analyticsRef, with a contract built with %s', (_label, build) => {
  const contracts = build();
  const validate = (path: string, value: unknown) =>
    validateInboundOp({surfaceId: SURFACE_ID, path, value}, registry, contracts);

  it('on a whole state is left out, and the state is updated', () => {
    expect(validate(WHOLE, {products: [], analyticsRef: 'r'})).toEqual({
      kind: 'forward',
      path: WHOLE,
      value: {products: []},
    });
  });

  it('on a product inside a list is left out, and the state is updated', () => {
    expect(validate(WHOLE, {products: [{name: 'a'}, {name: 'b', analyticsRef: 'r'}]})).toEqual({
      kind: 'forward',
      path: WHOLE,
      value: {products: [{name: 'a'}, {name: 'b'}]},
    });
  });

  it('on a product and its child is left out, and the state is updated', () => {
    expect(
      validate(WHOLE, {
        products: [{name: 'a', analyticsRef: 'r', children: [{name: 'c', analyticsRef: 's'}]}],
      })
    ).toEqual({
      kind: 'forward',
      path: WHOLE,
      value: {products: [{name: 'a', children: [{name: 'c'}]}]},
    });
  });

  // `ProductSummaryState.product` has this shape. Zod 3 and Zod 4.5 or later report the product's
  // own issues; an earlier Zod 4 reports an `invalid_union`, covered below.
  it('on a product inside a nullable union is left out, and the state is updated', () => {
    expect(validate(WHOLE, {products: [], featured: {name: 'a', analyticsRef: 'r'}})).toEqual({
      kind: 'forward',
      path: WHOLE,
      value: {products: [], featured: {name: 'a'}},
    });
  });

  it('on a partial op is left out, and the op is kept', () => {
    const path = `${WHOLE}/products`;
    expect(validate(path, [{name: 'a', analyticsRef: 'r'}])).toEqual({
      kind: 'forward',
      path,
      value: [{name: 'a'}],
    });
  });

  it('leaves the op value untouched', () => {
    const value = {products: [{name: 'a', analyticsRef: 'r'}]};
    validate(WHOLE, value);
    expect(value).toEqual({products: [{name: 'a', analyticsRef: 'r'}]});
  });

  it('does not keep an op with another undeclared field', () => {
    expect(validate(WHOLE, {products: [{name: 'a', surprise: true}]})).toEqual(DROPPED);
  });

  it('does not keep an op with another undeclared field beside it', () => {
    expect(validate(WHOLE, {products: [{name: 'a', analyticsRef: 'r', surprise: true}]})).toEqual(
      DROPPED
    );
  });

  it('does not keep an op that also has a field of the wrong type', () => {
    expect(validate(WHOLE, {products: [{name: 1, analyticsRef: 'r'}]})).toEqual(DROPPED);
  });

  it('does not keep an op that also misses a required field', () => {
    expect(validate(WHOLE, {products: [{analyticsRef: 'r'}]})).toEqual(DROPPED);
  });

  it('on a node state of a whole-model replacement is left out, and the model is replaced', () => {
    const value = {state: {[PRODUCTS_ID]: {products: [{name: 'a', analyticsRef: 'r'}]}}};

    expect(validate('', value)).toEqual({
      kind: 'forward',
      path: '',
      value: {state: {[PRODUCTS_ID]: {products: [{name: 'a'}]}}},
    });
    expect(value.state[PRODUCTS_ID].products[0]).toHaveProperty('analyticsRef', 'r');
  });

  it('does not keep a whole-model replacement with another undeclared field', () => {
    expect(
      validate('', {
        state: {[PRODUCTS_ID]: {products: [{name: 'a', analyticsRef: 'r', surprise: 1}]}},
      })
    ).toEqual(DROPPED);
  });

  it('on a node state of an inline dataModel is left out, and the node state is kept', () => {
    const dataModel = {state: {[PRODUCTS_ID]: {products: [{name: 'a', analyticsRef: 'r'}]}}};

    expect(validateInlineDataModel(SURFACE_ID, dataModel, registry, contracts)).toEqual({
      state: {[PRODUCTS_ID]: {products: [{name: 'a'}]}},
    });
    expect(dataModel.state[PRODUCTS_ID].products[0]).toHaveProperty('analyticsRef', 'r');
  });

  it('does not keep a node state of an inline dataModel with another undeclared field', () => {
    const dataModel = {
      state: {[PRODUCTS_ID]: {products: [{name: 'a', analyticsRef: 'r', surprise: 1}]}},
    };

    expect(validateInlineDataModel(SURFACE_ID, dataModel, registry, contracts)).toEqual({
      state: {},
    });
  });
});

/**
 * Before 4.5, Zod 4 reports an option that fails on an undeclared key as one
 * `invalid_union`, with each option's issues relative to the union, as the
 * `zod/v4` of zod 3.25.76 still does. The installed Zod no longer reports it, so
 * these issues are built by hand.
 */
describe('an undeclared analyticsRef inside an invalid_union', () => {
  const product = z4.strictObject({
    name: z4.string(),
    children: z4.array(z4.strictObject({name: z4.string()})).optional(),
  });
  const schema = z4.strictObject({featured: z4.union([product, z4.null()])});
  const unionOf = (productIssues: unknown[]) => ({
    code: 'invalid_union',
    path: ['featured'],
    message: 'Invalid input',
    errors: [
      productIssues,
      [{code: 'invalid_type', expected: 'null', path: [], message: 'Invalid input'}],
    ],
  });
  const undeclared = (path: (string | number)[]) => ({
    code: 'unrecognized_keys',
    keys: ['analyticsRef'],
    path,
    message: 'Unrecognized key',
  });

  it('is left out of the option it was reported on, and of its children', () => {
    const value = {
      featured: {name: 'a', analyticsRef: 'r', children: [{name: 'c', analyticsRef: 's'}]},
    };
    const issues = [unionOf([undeclared(['children', 0]), undeclared([])])];

    expect(parseWithoutUndeclaredAnalyticsRefs(schema, value, issues)).toEqual({
      data: {featured: {name: 'a', children: [{name: 'c'}]}},
    });
    expect(value.featured.analyticsRef).toBe('r');
  });

  it('is not left out when no option failed only on analyticsRef', () => {
    const value = {featured: {name: 1, analyticsRef: 'r'}};
    const issues = [
      unionOf([
        undeclared([]),
        {code: 'invalid_type', expected: 'string', path: ['name'], message: 'Invalid input'},
      ]),
    ];

    expect(parseWithoutUndeclaredAnalyticsRefs(schema, value, issues)).toBeUndefined();
  });
});
