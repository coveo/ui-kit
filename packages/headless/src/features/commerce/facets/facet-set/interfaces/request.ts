import type {
  DateRangeRequest,
  NumericRangeRequest,
} from '../../../../../controllers/commerce/core/facets/headless-core-commerce-facet.js';
import type {BaseFacetValueRequest} from '../../../../facets/facet-api/request.js';
import type {
  FacetRequest,
  FacetValueRequest,
} from '../../../../facets/facet-set/interfaces/request.js';
import type {
  CategoryFacetDelimitingCharacter,
  FacetType,
  NumericFacetExtraProperties,
} from './common.js';

type FreezableFacetRequestProperties = {
  preventAutoSelect: boolean;
  freezeCurrentValues?: boolean;
};

export type CategoryFacetRequest = BaseCommerceFacetRequest<
  CategoryFacetValueRequest,
  'hierarchical'
> &
  CategoryFacetDelimitingCharacter &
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
  NumericFacetExtraProperties &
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
    CategoryFacetDelimitingCharacter & NumericFacetExtraProperties & FreezableFacetRequestProperties
  >;
