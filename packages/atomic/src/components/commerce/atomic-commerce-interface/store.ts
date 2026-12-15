import {type ChildProduct, type CommerceEngine, Selectors} from '@coveo/headless/commerce';
import {DEFAULT_MOBILE_BREAKPOINT} from '../../../utils/replace-breakpoint-utils';
import {
  type BaseStore,
  createBaseStore,
  type ResultListInfo,
  setLoadingFlag,
  unsetLoadingFlag,
} from '../../common/interface/store';
import type {NumberFormatter} from '../../common/formats/format-common';
import {makeDesktopQuery} from '../../search/atomic-search-layout/search-layout';

/**
 * Presentation options that an implementer sets for the commerce facets matching a facet ID or a field.
 */
export interface CommerceFacetOptions {
  numberFormat?: NumberFormatter;
}

export interface CommerceFacetOptionsTarget {
  facetId?: string;
  field?: string;
}

interface CommerceFacetOptionsEntry extends CommerceFacetOptionsTarget {
  owner: Element;
  options: CommerceFacetOptions;
}

interface Data {
  loadingFlags: string[];
  iconAssetsPath: string;
  resultList: ResultListInfo | undefined;
  mobileBreakpoint: string;
  activeProductChild: ChildProduct | undefined;
  facetOptions: CommerceFacetOptionsEntry[];
}

export type CommerceStore = BaseStore<Data> & {
  unsetLoadingFlag(loadingFlag: string): void;
  setLoadingFlag(flag: string): void;
  isMobile(): boolean;
  getUniqueIDFromEngine(engine: CommerceEngine): string;
  setFacetOptions(
    owner: Element,
    target: CommerceFacetOptionsTarget,
    options: CommerceFacetOptions
  ): void;
  removeFacetOptions(owner: Element): void;
  getFacetOptions(facet: {facetId: string; field: string}): CommerceFacetOptions;
};

export function createCommerceStore(type: 'search' | 'product-listing'): CommerceStore {
  const store = createBaseStore<Data>({
    loadingFlags: [],
    iconAssetsPath: '',
    resultList: undefined,
    mobileBreakpoint: DEFAULT_MOBILE_BREAKPOINT,
    activeProductChild: undefined,
    facetOptions: [],
  });

  const matchesFacetId = (entry: CommerceFacetOptionsEntry, facetId: string) =>
    entry.facetId !== undefined && entry.facetId === facetId;

  const matchesField = (entry: CommerceFacetOptionsEntry, field: string) =>
    entry.facetId === undefined && entry.field !== undefined && entry.field === field;

  return {
    ...store,

    unsetLoadingFlag(loadingFlag: string) {
      unsetLoadingFlag(store, loadingFlag);
    },

    setLoadingFlag(loadingFlag: string) {
      setLoadingFlag(store, loadingFlag);
    },

    setFacetOptions(owner, target, options) {
      store.state.facetOptions = [
        ...store.state.facetOptions.filter((entry) => entry.owner !== owner),
        {owner, facetId: target.facetId, field: target.field, options},
      ];
    },

    removeFacetOptions(owner) {
      store.state.facetOptions = store.state.facetOptions.filter((entry) => entry.owner !== owner);
    },

    getFacetOptions({facetId, field}) {
      const entries = store.state.facetOptions;
      const byField = entries.filter((entry) => matchesField(entry, field));
      const byFacetId = entries.filter((entry) => matchesFacetId(entry, facetId));
      return Object.assign(
        {},
        ...byField.map((e) => e.options),
        ...byFacetId.map((e) => e.options)
      );
    },

    isMobile() {
      return !window.matchMedia(makeDesktopQuery(store.state.mobileBreakpoint)).matches;
    },

    getUniqueIDFromEngine(engine: CommerceEngine): string {
      switch (type) {
        case 'search':
          return Selectors.Search.responseIdSelector(engine);
        case 'product-listing':
          return Selectors.ProductListing.responseIdSelector(engine);
      }
    },
  };
}
