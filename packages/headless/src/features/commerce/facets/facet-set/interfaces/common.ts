export type NumericFacetExtraProperties = {
  domain?: NumericFacetDomain;
  interval: NumericFacetInterval;
};

type NumericFacetDomain = {
  min: number;
  max: number;
  /**
   * @deprecated The Commerce API always returns `0` for this property, with no replacement. This property will be
   * removed in the next major version.
   */
  increment: number;
};

type NumericFacetInterval = 'continuous' | 'discrete' | 'even' | 'equiprobable';

export type CategoryFacetDelimitingCharacter = {
  /**
   * @deprecated The Commerce API always returns `|` for this property, with no replacement. This property will be
   * removed in the next major version.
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
