import type {
  DateRangeRequest,
  NumericRangeRequest,
} from '../../../../../controllers/commerce/core/facets/headless-core-commerce-facet.js';
import type {BaseFacetValueRequest} from '../../../../facets/facet-api/request.js';
import type {
  FacetRequest,
  FacetValueRequest,
} from '../../../../facets/facet-set/interfaces/request.js';
import type {FacetType, NumericFacetExtraProperties} from './common.js';

type CategoryFacetRequestDelimitingCharacter = {
  /**
   * @deprecated The Commerce API ignores this property, with no replacement. This property will be removed in the next
   * major version.
   */
  delimitingCharacter: string;
};

type NumericFacetRequestExtraProperties = Pick<NumericFacetExtraProperties, 'interval'> & {
  /**
   * @deprecated The Commerce API ignores this property, with no replacement. This property will be removed in the next
   * major version.
   */
  domain?: NumericFacetExtraProperties['domain'];
};

type FreezableFacetRequestProperties = {
  /**
   * @deprecated The Commerce API has never used this property, with no replacement. This property will be removed in
   * the next major version.
   */
  preventAutoSelect: boolean;
  freezeCurrentValues?: boolean;
};

export type CategoryFacetRequest = BaseCommerceFacetRequest<
  CategoryFacetValueRequest,
  'hierarchical'
> &
  CategoryFacetRequestDelimitingCharacter &
  FreezableFacetRequestProperties & {
    retrieveCount?: number;
  };

export interface CategoryFacetValueRequest extends BaseFacetValueRequest {
  children: CategoryFacetValueRequest[];
  value: string;
}

export type DateFacetRequest = BaseCommerceFacetRequest<DateRangeRequest, 'dateRange'> &
  FreezableFacetRequestProperties;

export type NumericFacetRequest = BaseCommerceFacetRequest<NumericRangeRequest, 'numericalRange'> &
  NumericFacetRequestExtraProperties &
  FreezableFacetRequestProperties;

export type RegularFacetRequest = BaseCommerceFacetRequest<FacetValueRequest, 'regular'> &
  FreezableFacetRequestProperties;

type BaseCommerceFacetRequest<Value, Type extends FacetType> = Pick<
  FacetRequest,
  'facetId' | 'field'
> & {
  displayName?: string;
  type: Type;
  values: Value[];
  initialNumberOfValues?: number;
  numberOfValues?: number;
  /**
   * @deprecated The Commerce API only copies this property back to the response, and removes it in June 2027, with no
   * replacement. This property will be removed in the next major version.
   */
  isFieldExpanded: boolean;
};

export type AnyFacetValueRequest =
  | FacetValueRequest
  | CategoryFacetValueRequest
  | NumericRangeRequest
  | DateRangeRequest;

export type AnyFacetRequest = BaseCommerceFacetRequest<AnyFacetValueRequest, FacetType> &
  Partial<
    CategoryFacetRequestDelimitingCharacter &
      NumericFacetRequestExtraProperties &
      FreezableFacetRequestProperties
  >;
