import {describe, expect, it} from 'vitest';
import {ComparisonTableStateSchema, ProductResearchCardStateSchema} from '@coveo/thermidor-schema';
import {converseSchemaResponses} from '@coveo/platform-mock-api/converse';
import type {ConverseEvent} from '@coveo/platform-mock-api/converse';

const {matchSchemaPrompt} = converseSchemaResponses;

function stateValues(events: ConverseEvent[]): unknown[] {
  return events
    .filter((event) => event.event === 'ACTIVITY_SNAPSHOT')
    .flatMap((event) => {
      const content = (event.data as {content?: {messages?: unknown[]}}).content;
      return (content?.messages ?? []) as Array<{updateDataModel?: {value?: unknown}}>;
    })
    .map((message) => message.updateDataModel?.value)
    .filter((value) => value !== undefined);
}

describe('related-documents prototype prompts', () => {
  it.each([10, 50, 100])(
    'perf research %i sends a valid card with that many documents',
    (count) => {
      const [state] = stateValues(matchSchemaPrompt(`perf research ${count}`));
      const parsed = ProductResearchCardStateSchema.parse(state);
      expect(parsed.relatedDocuments).toHaveLength(count);
    }
  );

  it.each([
    [2, 10],
    [3, 50],
    [4, 100],
  ])('perf compare %ix%i sends a valid table', (products, documents) => {
    const [state] = stateValues(matchSchemaPrompt(`perf compare ${products}x${documents}`));
    const parsed = ComparisonTableStateSchema.parse(state);
    expect(parsed.products).toHaveLength(products);
    for (const product of parsed.products) {
      expect(product.relatedDocuments).toHaveLength(documents);
    }
  });

  it('gives every document the prototype metadata keys, with an untyped share for an Other group', () => {
    const [state] = stateValues(matchSchemaPrompt('perf research 100'));
    const {relatedDocuments = []} = ProductResearchCardStateSchema.parse(state);
    for (const document of relatedDocuments) {
      expect(Array.isArray(document.metadata.equipment_model)).toBe(true);
      expect(typeof document.metadata.language).toBe('string');
    }
    const untyped = relatedDocuments.filter((document) => !('document_type' in document.metadata));
    expect(untyped.length).toBeGreaterThan(0);
    expect(untyped.length).toBeLessThan(relatedDocuments.length / 4);
  });

  it('sends the same documents on every run', () => {
    expect(matchSchemaPrompt('perf research 50')).toEqual(matchSchemaPrompt('perf research 50'));
  });
});
