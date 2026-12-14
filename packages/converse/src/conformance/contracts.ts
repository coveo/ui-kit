import {z} from 'zod4';
import type {ContractsSchema} from '@/src/session/contracts.js';
import type {Contracts} from './scenario.js';

type JsonSchemaInput = Parameters<typeof z.fromJSONSchema>[0];

/**
 * Builds the Zod contracts a TypeScript session takes from a scenario's language-neutral ones: a
 * discriminated union on `component` of one strict member per component, with its `state` and
 * `actions` optional, the shape `@coveo/converse-schema` generates. A port builds its own
 * contract type from the same JSON Schemas.
 */
export function buildContracts(contracts: Contracts): ContractsSchema {
  const members = Object.entries(contracts).map(([component, contract]) => {
    const shape: Record<string, z.ZodType> = {component: z.literal(component)};
    if (contract.state) {
      shape.state = z.fromJSONSchema(contract.state as JsonSchemaInput).optional();
    }
    if (contract.actions) {
      const actions = Object.fromEntries(
        Object.entries(contract.actions).map(([name, payload]) => [
          name,
          z.strictObject({payload: z.fromJSONSchema(payload as JsonSchemaInput)}),
        ])
      );
      shape.actions = z.strictObject(actions).optional();
    }
    return z.strictObject(shape);
  });
  if (members.length === 0) {
    throw new Error('A scenario declares at least one component contract.');
  }
  const [first, ...rest] = members;
  return z.discriminatedUnion('component', [first, ...rest]) as unknown as ContractsSchema;
}
