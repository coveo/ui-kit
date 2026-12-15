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
 * Presentation options that an implementer sets for the commerce facets of a field.
 */
export interface CommerceFacetOptions {
  numberFormat?: NumberFormatter;
  displayValuesAs?: 'checkbox' | 'link' | 'box';
}

interface CommerceFacetOptionsEntry {
  owner: Element;
  field: string;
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
  setFacetOptions(owner: Element, field: string, options: CommerceFacetOptions): void;
  removeFacetOptions(owner: Element): void;
  getFacetOptions(field: string): CommerceFacetOptions;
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

  return {
    ...store,

    unsetLoadingFlag(loadingFlag: string) {
      unsetLoadingFlag(store, loadingFlag);
    },

    setLoadingFlag(loadingFlag: string) {
      setLoadingFlag(store, loadingFlag);
    },

    setFacetOptions(owner, field, options) {
      store.state.facetOptions = [
        ...store.state.facetOptions.filter((entry) => entry.owner !== owner),
        {owner, field, options},
      ];
    },

    removeFacetOptions(owner) {
      store.state.facetOptions = store.state.facetOptions.filter((entry) => entry.owner !== owner);
    },

    getFacetOptions(field) {
      return Object.assign(
        {},
        ...store.state.facetOptions
          .filter((entry) => entry.field === field)
          .map((entry) => entry.options)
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
