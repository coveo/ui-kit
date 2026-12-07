import {describe, expect, it} from 'vitest';
import {z as z3} from 'zod/v3';
import {z as z4} from 'zod/v4';
import type {ContractsSchema} from './contracts.js';
import {validateInboundOp} from './in-transit-validation.js';
import type {NodeIdentityRegistry} from './in-transit-validation.js';
import {statePath} from './state-path.js';

/**
 * The temporary `analyticsRef` tolerance, through `validateInboundOp`, against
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

  // `ProductSummaryState.product` has this shape. Each Zod major reports the product's own issues
  // rather than an `invalid_union`, and the tolerance relies on it.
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
});
