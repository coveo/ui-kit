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
  /**
   * @deprecated The Commerce API stops returning this property in June 2027, with no replacement. This property will
   * be removed in the next major version.
   */
  isAutoSelected: boolean;
  /**
   * @deprecated The Commerce API stops returning this property in June 2027, with no replacement. This property will
   * be removed in the next major version.
   */
  isSuggested: boolean;
}

export interface CategoryFacetValue extends BaseFacetValue, SharedFacetValueProperties {
  value: string;
  path: string[];
  isLeafValue: boolean;
  children: CategoryFacetValue[];
  moreValuesAvailable: boolean;
}

export type DateFacetResponse = BaseFacetResponse<DateFacetValue, 'dateRange'>;

/**
 * @deprecated The Commerce API removes date range facets in June 2027, with no replacement. This type will be
 * removed in the next major version.
 */
export type DateFacetValue = RangeFacetValue<string>;

export type NumericFacetResponse = BaseFacetResponse<NumericFacetValue, 'numericalRange'> &
  NumericFacetExtraProperties;

export type NumericFacetValue = RangeFacetValue<number>;

export type RegularFacetResponse = BaseFacetResponse<RegularFacetValue, 'regular'> &
  InitialNumberOfValuesProperty;

export interface RegularFacetValue extends BaseFacetValue, SharedFacetValueProperties {
  value: string;
  /**
   * @deprecated Use the facet's `moreValuesAvailable` property instead.
   */
  moreValuesAvailable: boolean;
}

interface RangeFacetValue<T> extends BaseFacetValue, SharedFacetValueProperties {
  start: T;
  end: T;
  endInclusive: boolean;
  /**
   * @deprecated Use the facet's `moreValuesAvailable` property instead.
   */
  moreValuesAvailable: boolean;
}

interface BaseFacetResponse<Value extends BaseFacetValue, Type extends FacetType> {
  facetId: string;
  field: string;
  displayName: string;
  /**
   * @deprecated The Commerce API only copies this property from the request, and removes it in June 2027, with no
   * replacement. This property will be removed in the next major version.
   */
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

export type AnyFacetValueResponse =
  | RegularFacetValue
  | NumericFacetValue
  | DateFacetValue
  | CategoryFacetValue;

type MappedFacetResponse = {
  [T in FacetType]: T extends 'numericalRange'
    ? NumericFacetResponse
    : T extends 'regular'
      ? RegularFacetResponse
      : T extends 'dateRange'
        ? DateFacetResponse
        : T extends 'hierarchical'
          ? CategoryFacetResponse
          : never;
};

export type AnyFacetResponse = MappedFacetResponse[FacetType];
