export type NumericFacetExtraProperties = {
  domain?: NumericFacetDomain;
  interval: NumericFacetInterval;
};

type NumericFacetDomain = {
  min: number;
  max: number;
  /**
   * @deprecated The Commerce API always returns `0` for this property. It will be removed in the next major version,
   * with no replacement.
   */
  increment: number;
};

type NumericFacetInterval = 'continuous' | 'discrete' | 'even' | 'equiprobable';

export type CategoryFacetDelimitingCharacter = {
  /**
   * @deprecated The Commerce API always returns `|` for this property. It will be removed in the next major version,
   * with no replacement.
   */
  delimitingCharacter: string;
};

/**
 * The type of a commerce facet.
 *
 * The `'dateRange'` type is deprecated: the Commerce API removes date range facets in June 2027, with no
 * replacement, and the next major version removes it from this type.
 */
export type FacetType = 'regular' | 'dateRange' | 'numericalRange' | 'hierarchical';
