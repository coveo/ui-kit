import type {NumericRangeRequest} from '../../../../../controllers/commerce/core/facets/headless-core-commerce-facet.js';
import type {BaseFacetValueRequest} from '../../../../facets/facet-api/request.js';
import type {
  FacetRequest,
  FacetValueRequest,
} from '../../../../facets/facet-set/interfaces/request.js';
import type {FacetType, NumericFacetExtraProperties} from './common.js';

type NumericFacetIntervalProperty = Pick<NumericFacetExtraProperties, 'interval'>;

export type CategoryFacetRequest = BaseCommerceFacetRequest<
  CategoryFacetValueRequest,
  'hierarchical'
>;

export interface CategoryFacetValueRequest extends BaseFacetValueRequest {
  children: CategoryFacetValueRequest[];
  value: string;
}

export type NumericFacetRequest = BaseCommerceFacetRequest<NumericRangeRequest, 'numericalRange'> &
  NumericFacetIntervalProperty;

export type RegularFacetRequest = BaseCommerceFacetRequest<FacetValueRequest, 'regular'>;

type BaseCommerceFacetRequest<Value, Type extends FacetType> = Pick<
  FacetRequest,
  'facetId' | 'field'
> & {
  displayName?: string;
  type: Type;
  values: Value[];
  initialNumberOfValues?: number;
  numberOfValues?: number;
  freezeCurrentValues?: boolean;
};

export type AnyFacetValueRequest =
  | FacetValueRequest
  | CategoryFacetValueRequest
  | NumericRangeRequest;

export type AnyFacetRequest = BaseCommerceFacetRequest<AnyFacetValueRequest, FacetType> &
  Partial<NumericFacetIntervalProperty>;

/**
 * A facet in the facet list of a commerce search, listing or facet value search request: only the properties that the
 * Commerce API reads.
 */
export type CommerceAPIFacetRequest = Pick<
  AnyFacetRequest,
  'field' | 'type' | 'values' | 'numberOfValues' | 'freezeCurrentValues' | 'interval'
>;
