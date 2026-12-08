import type {FacetValueState} from '../../../../facets/facet-api/value.js';
import type {
  CategoryFacetDelimitingCharacter,
  FacetType,
  NumericFacetExtraProperties,
} from './common.js';

export type CategoryFacetResponse = BaseFacetResponse<CategoryFacetValue, 'hierarchical'> &
  CategoryFacetDelimitingCharacter &
  InitialNumberOfValuesProperty;

interface InitialNumberOfValuesProperty {
  initialNumberOfValues?: number;
}

interface SharedFacetValueProperties {
  numberOfResults: number;
}

export interface CategoryFacetValue extends BaseFacetValue, SharedFacetValueProperties {
  value: string;
  path: string[];
  isLeafValue: boolean;
  children: CategoryFacetValue[];
  /**
   * Whether more child values are available. Only the selected value sets it: the other values can be `null`.
   */
  moreValuesAvailable: boolean | null;
}

export type NumericFacetResponse = BaseFacetResponse<NumericFacetValue, 'numericalRange'> &
  NumericFacetExtraProperties;

export type NumericFacetValue = RangeFacetValue<number>;

export type RegularFacetResponse = BaseFacetResponse<RegularFacetValue, 'regular'> &
  InitialNumberOfValuesProperty;

export interface RegularFacetValue extends BaseFacetValue, SharedFacetValueProperties {
  value: string;
}

interface RangeFacetValue<T> extends BaseFacetValue, SharedFacetValueProperties {
  start: T;
  end: T;
  endInclusive: boolean;
}

interface BaseFacetResponse<Value extends BaseFacetValue, Type extends FacetType> {
  facetId: string;
  field: string;
  displayName: string;
  isFieldExpanded: boolean;
  moreValuesAvailable: boolean;
  fromAutoSelect: boolean;
  values: Value[];
  type: Type;
  numberOfValues: number;
}

export interface BaseFacetValue {
  state: FacetValueState;
}

export type AnyFacetValueResponse = RegularFacetValue | NumericFacetValue | CategoryFacetValue;

type MappedFacetResponse = {
  [T in FacetType]: T extends 'numericalRange'
    ? NumericFacetResponse
    : T extends 'regular'
      ? RegularFacetResponse
      : T extends 'hierarchical'
        ? CategoryFacetResponse
        : never;
};

export type AnyFacetResponse = MappedFacetResponse[FacetType];
