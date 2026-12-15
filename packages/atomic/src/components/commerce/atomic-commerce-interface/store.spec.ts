import {type CommerceEngine, Selectors} from '@coveo/headless/commerce';
import {describe, expect, it, vi} from 'vitest';
import {createCommerceStore} from './store';

vi.mock('@coveo/headless/commerce', {spy: true});

describe('CommerceStore', () => {
  it('should set and unset loading flags correctly', () => {
    const store = createCommerceStore('search');
    const loadingFlag = 'test-loading-flag';

    expect(store.state.loadingFlags).not.toContain(loadingFlag);

    store.setLoadingFlag(loadingFlag);
    expect(store.state.loadingFlags).toContain(loadingFlag);

    store.unsetLoadingFlag(loadingFlag);
    expect(store.state.loadingFlags).not.toContain(loadingFlag);
  });

  it('should correctly identify mobile state', () => {
    const store = createCommerceStore('search');
    const originalMatchMedia = window.matchMedia;

    window.matchMedia = vi.fn().mockImplementation((query) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
    }));

    expect(store.isMobile()).toBe(true);

    window.matchMedia = vi.fn().mockImplementation((query) => ({
      matches: true,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
    }));

    expect(store.isMobile()).toBe(false);

    window.matchMedia = originalMatchMedia;
  });

  it('should return unique ID from engine based on type', () => {
    const mockEngine = {
      state: {},
    } as unknown as CommerceEngine;

    const searchStore = createCommerceStore('search');
    const productListingStore = createCommerceStore('product-listing');

    vi.spyOn(Selectors.Search, 'responseIdSelector').mockReturnValue('search-id');
    vi.spyOn(Selectors.ProductListing, 'responseIdSelector').mockReturnValue('product-listing-id');

    expect(searchStore.getUniqueIDFromEngine(mockEngine)).toBe('search-id');
    expect(productListingStore.getUniqueIDFromEngine(mockEngine)).toBe('product-listing-id');
  });

  describe('facet options', () => {
    const facet = {facetId: 'price_pack', field: 'ec_pack_price'};
    const formatter = (value: number) => `#${value}`;
    const otherFormatter = (value: number) => `@${value}`;

    it('should return no options when none match', () => {
      const store = createCommerceStore('search');

      expect(store.getFacetOptions(facet)).toEqual({});
    });

    it('should return the options registered for the field', () => {
      const store = createCommerceStore('search');
      store.setFacetOptions(
        document.createElement('div'),
        {field: 'ec_pack_price'},
        {
          numberFormat: formatter,
        }
      );

      expect(store.getFacetOptions(facet).numberFormat).toBe(formatter);
    });

    it('should return the options registered for the facet ID', () => {
      const store = createCommerceStore('search');
      store.setFacetOptions(
        document.createElement('div'),
        {facetId: 'price_pack'},
        {
          numberFormat: formatter,
        }
      );

      expect(store.getFacetOptions(facet).numberFormat).toBe(formatter);
    });

    it('should prefer the options registered for the facet ID over those for the field', () => {
      const store = createCommerceStore('search');
      store.setFacetOptions(
        document.createElement('div'),
        {facetId: 'price_pack'},
        {
          numberFormat: formatter,
        }
      );
      store.setFacetOptions(
        document.createElement('div'),
        {field: 'ec_pack_price'},
        {
          numberFormat: otherFormatter,
        }
      );

      expect(store.getFacetOptions(facet).numberFormat).toBe(formatter);
    });

    it('should ignore the field of an entry that has a facet ID', () => {
      const store = createCommerceStore('search');
      store.setFacetOptions(
        document.createElement('div'),
        {facetId: 'another_facet', field: 'ec_pack_price'},
        {numberFormat: formatter}
      );

      expect(store.getFacetOptions(facet)).toEqual({});
    });

    it('should replace the options of the same owner', () => {
      const store = createCommerceStore('search');
      const owner = document.createElement('div');
      store.setFacetOptions(owner, {field: 'ec_pack_price'}, {numberFormat: formatter});
      store.setFacetOptions(owner, {field: 'ec_pack_price'}, {numberFormat: otherFormatter});

      expect(store.state.facetOptions).toHaveLength(1);
      expect(store.getFacetOptions(facet).numberFormat).toBe(otherFormatter);
    });

    it('should remove the options of an owner', () => {
      const store = createCommerceStore('search');
      const owner = document.createElement('div');
      store.setFacetOptions(owner, {field: 'ec_pack_price'}, {numberFormat: formatter});
      store.removeFacetOptions(owner);

      expect(store.getFacetOptions(facet)).toEqual({});
    });

    it('should notify facetOptions listeners when options change', () => {
      const store = createCommerceStore('search');
      const listener = vi.fn();
      store.onChange('facetOptions', listener);
      store.setFacetOptions(document.createElement('div'), {field: 'ec_pack_price'}, {});

      expect(listener).toHaveBeenCalled();
    });
  });
});
