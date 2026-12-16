import fc from 'fast-check';
import {describe, expect, it} from 'vitest';
import {z} from 'zod/v4';
import type {ContractsSchema} from './contracts.js';
import {validateActionPayload} from './action-payload-validation.js';

/**
 * The executable specification of outbound action validation (ADR-014: the consumer supplies the
 * contracts, and the session validates against them, never against a schema of its own):
 *
 * 1. A payload is valid exactly when the action's payload schema parses it.
 * 2. An invalid one is reported with each issue as `path: message`, the path dotted, `<root>` for
 *    the payload itself, the issues separated by `; `.
 * 3. A component or action the contracts don't declare, or one without an action object or a
 *    payload schema, is refused with a reason naming it.
 */

const payloadSchema = z.strictObject({
  query: z.string().min(1),
  page: z.number().int().min(0),
  filters: z.strictObject({price: z.strictObject({min: z.number()})}).optional(),
});

/** The reason the specification gives for the issues of `context`. */
function expectedReason(context: unknown): string {
  const result = payloadSchema.safeParse(context);
  return result.success
    ? ''
    : result.error.issues
        .map((issue) => `${issue.path.map(String).join('.') || '<root>'}: ${issue.message}`)
        .join('; ');
}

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

describe('outbound action payload contract (injected contracts)', () => {
  it('accepts every generated payload conforming to the selected action schema', () => {
    fc.assert(
      fc.property(
        fc.record({
          query: fc.string({minLength: 1, maxLength: 24}),
          page: fc.integer({min: 0, max: 1_000}),
        }),
        (context) => {
          expect(validateActionPayload('Pagination', 'selectPage', context, contracts)).toEqual({
            valid: true,
          });
        }
      ),
      {numRuns: 100}
    );
  });

  it('agrees with safeParse for arbitrary payloads, and reports each issue by its path', () => {
    const payloadArb = fc.oneof(
      fc.jsonValue(),
      fc.record(
        {
          query: fc.oneof(fc.string({maxLength: 4}), fc.integer()),
          page: fc.oneof(fc.integer({min: -2, max: 2}), fc.string({maxLength: 2})),
          filters: fc.oneof(
            fc.record({
              price: fc.oneof(
                fc.record({min: fc.oneof(fc.integer(), fc.string())}),
                fc.constant(null)
              ),
            }),
            fc.constant([])
          ),
        },
        {requiredKeys: []}
      )
    );
    fc.assert(
      fc.property(payloadArb, (context) => {
        const result = validateActionPayload('Pagination', 'selectPage', context, contracts);
        expect(result).toEqual(
          payloadSchema.safeParse(context).success
            ? {valid: true}
            : {valid: false, reason: expectedReason(context)}
        );
      }),
      {numRuns: 200}
    );
  });
});
