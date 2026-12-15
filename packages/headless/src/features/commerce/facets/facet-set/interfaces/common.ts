export type NumericFacetExtraProperties = {
  domain?: NumericFacetDomain;
  interval: NumericFacetInterval;
};

type NumericFacetDomain = {
  min: number;
  max: number;
};

type NumericFacetInterval = 'continuous' | 'discrete' | 'even' | 'equiprobable';

/**
 * The type of a commerce facet.
 */
export type FacetType = 'regular' | 'numericalRange' | 'hierarchical';
