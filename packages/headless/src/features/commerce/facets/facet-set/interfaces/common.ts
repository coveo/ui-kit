export type NumericFacetExtraProperties = {
  domain?: NumericFacetDomain;
  interval: NumericFacetInterval;
};

type NumericFacetDomain = {
  min: number;
  max: number;
  increment: number;
};

type NumericFacetInterval = 'continuous' | 'discrete' | 'even' | 'equiprobable';

export type CategoryFacetDelimitingCharacter = {
  delimitingCharacter: string;
};

/**
 * The type of a commerce facet.
 */
export type FacetType = 'regular' | 'numericalRange' | 'hierarchical';
