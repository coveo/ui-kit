import {describe, expect, it} from 'vitest';
import {z} from 'zod/v4';
import type {ContractsSchema} from './contracts.js';
import {validateActionPayload} from './action-payload-validation.js';

const payloadSchema = z.strictObject({
  query: z.string().min(1),
  page: z.number().int().min(0),
  filters: z.strictObject({price: z.strictObject({min: z.number()})}).optional(),
});

const contracts = z.discriminatedUnion('component', [
  z.strictObject({
    component: z.literal('Pagination'),
    actions: z
      .strictObject({
        selectPage: z.strictObject({payload: payloadSchema}),
      })
      .optional(),
  }),
  z.strictObject({component: z.literal('SessionShell')}),
]) as unknown as ContractsSchema;

describe('validateActionPayload refusals and diagnostics', () => {
  it('rejects unknown components and actions with identifying diagnostics', () => {
    expect(validateActionPayload('Unknown', 'selectPage', {}, contracts)).toEqual({
      valid: false,
      reason: 'no action contract for component "Unknown"',
    });
    expect(validateActionPayload('Pagination', 'missing', {}, contracts)).toEqual({
      valid: false,
      reason: 'unknown action "missing" for component "Pagination"',
    });
  });

  it('rejects components without an action object or a payload schema', () => {
    expect(validateActionPayload('SessionShell', 'initialize', {}, contracts)).toEqual({
      valid: false,
      reason: 'component "SessionShell" declares no actions',
    });

    const malformedActions = {
      options: [
        {
          shape: {
            component: {value: 'Malformed'},
            actions: z.string(),
          },
        },
      ],
    } as unknown as ContractsSchema;
    expect(validateActionPayload('Malformed', 'action', {}, malformedActions)).toEqual({
      valid: false,
      reason: 'component "Malformed" declares no actions',
    });

    for (const shape of [[], 42]) {
      const nonObjectActions = {
        options: [
          {
            shape: {
              component: {value: 'NonObjectActions'},
              actions: {shape},
            },
          },
        ],
      } as unknown as ContractsSchema;
      expect(validateActionPayload('NonObjectActions', 'action', {}, nonObjectActions)).toEqual({
        valid: false,
        reason: 'component "NonObjectActions" declares no actions',
      });
    }

    const missingPayload = z.discriminatedUnion('component', [
      z.strictObject({
        component: z.literal('MissingPayload'),
        actions: z.strictObject({action: z.strictObject({})}),
      }),
    ]) as unknown as ContractsSchema;
    expect(validateActionPayload('MissingPayload', 'action', {}, missingPayload)).toEqual({
      valid: false,
      reason: 'action "action" for component "MissingPayload" declares no payload schema',
    });
  });

  it('formats root and multiple field issues for diagnostics', () => {
    const rootFailure = z.discriminatedUnion('component', [
      z.strictObject({
        component: z.literal('Root'),
        actions: z.strictObject({action: z.strictObject({payload: z.string()})}),
      }),
    ]) as unknown as ContractsSchema;
    const rootResult = validateActionPayload('Root', 'action', {}, rootFailure);
    expect(rootResult).toMatchObject({valid: false});
    if (!rootResult.valid) {
      expect(rootResult.reason).toContain('<root>:');
    }

    const fieldsResult = validateActionPayload(
      'Pagination',
      'selectPage',
      {query: 1, page: -1},
      contracts
    );
    expect(fieldsResult).toMatchObject({valid: false});
    if (!fieldsResult.valid) {
      expect(fieldsResult.reason).toContain('query:');
      expect(fieldsResult.reason).toContain('page:');
      expect(fieldsResult.reason).toContain('; ');
    }

    const nestedContracts = z.discriminatedUnion('component', [
      z.strictObject({
        component: z.literal('Nested'),
        actions: z.strictObject({
          update: z.strictObject({
            payload: z.strictObject({filters: z.strictObject({page: z.number()})}),
          }),
        }),
      }),
    ]) as unknown as ContractsSchema;
    const nestedResult = validateActionPayload(
      'Nested',
      'update',
      {filters: {page: 'not a number'}},
      nestedContracts
    );
    expect(nestedResult).toMatchObject({valid: false});
    if (!nestedResult.valid) {
      expect(nestedResult.reason).toContain('filters.page:');
    }
  });
});
