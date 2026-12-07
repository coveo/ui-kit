import {describe, expect, it} from 'vitest';
import {buildParameterSerializer} from './parameters-serializer.ssr.js';

describe('buildParameterSerializer', () => {
  const {serialize, deserialize} = buildParameterSerializer();
  const retiredFacetParameters =
    'df-date=2026/01/01@00:00:00..2026/06/30@23:59:59&dfExcluded-date=2026/07/01@00:00:00..2026/12/31@23:59:59&lf-store=nearby&fExcluded-color=red&nfExcluded-price=0..10&mnfExcluded-weight=0..10';

  describe('#serialize', () => {
    it('replaces the commerce parameters of the URL and keeps the other parameters', () => {
      const url = new URL('https://example.com/search?utm_source=mail&q=old&f-brand=Acme');

      const result = new URL(serialize({q: 'shoes', f: {color: ['red']}}, url));

      expect([...result.searchParams]).toEqual([
        ['utm_source', 'mail'],
        ['q', 'shoes'],
        ['f-color', 'red'],
      ]);
    });

    it('removes the retired df, lf and exclusion facet parameters from the URL', () => {
      const url = new URL(`https://example.com/search?utm_source=mail&${retiredFacetParameters}`);

      const result = new URL(serialize({q: 'shoes'}, url));

      expect([...result.searchParams]).toEqual([
        ['utm_source', 'mail'],
        ['q', 'shoes'],
      ]);
    });
  });

  describe('#deserialize', () => {
    it('ignores the retired df, lf and exclusion facet parameters', () => {
      const result = deserialize(new URLSearchParams(`f-brand=Acme&${retiredFacetParameters}`));

      expect(result).toEqual({f: {brand: ['Acme']}});
    });
  });
});
