import type {AnalyticsClientOrigin} from 'coveo.analytics/dist/definitions/client/analyticsRequestClient.js';
import type {CommerceApiMethod} from './commerce/commerce-metadata.js';
import type {SearchApiMethod, SearchOrigin} from './search/search-metadata.js';

export interface PlatformRequestOptions extends RequestInit {
  url: string;
}

export type PlatformClientOrigin =
  | AnalyticsClientOrigin
  | 'searchApiFetch'
  | 'insightApiFetch'
  | 'caseAssistApiFetch'
  | 'commerceApiFetch';

export interface RequestMetadata {
  /**
   * Method called on the client.
   */
  method: SearchApiMethod | CommerceApiMethod;
  /**
   * Origin of the client, helps differentiate in between features using the same method.
   */
  origin?: SearchOrigin;
}

export type PreprocessRequest = (
  /**
   * The HTTP request sent to the Platform.
   */
  request: PlatformRequestOptions,
  /**
   * Origin of the request.
   */
  clientOrigin: PlatformClientOrigin,
  /**
   * Optional metadata provided for the request.
   */
  metadata?: RequestMetadata
) => PlatformRequestOptions | Promise<PlatformRequestOptions>;

export const NoopPreprocessRequest: PreprocessRequest = (request) => request;

/**
 * Set by the Headless functions that wrap the `preprocessRequest` hook of a configuration, such as the server-side
 * rendering ones that add the `x-forwarded-for` header: the hook they call, or `undefined` when there is none.
 */
export const wrappedPreprocessRequest = Symbol('wrappedPreprocessRequest');

export interface PreprocessRequestWrapper extends PreprocessRequest {
  [wrappedPreprocessRequest]?: PreprocessRequest;
}

/**
 * Returns the hook that a Headless wrapper calls, or the hook itself when it isn't a wrapper.
 */
export function unwrapPreprocessRequest(
  preprocessRequest: PreprocessRequestWrapper
): PreprocessRequest | undefined {
  return wrappedPreprocessRequest in preprocessRequest
    ? preprocessRequest[wrappedPreprocessRequest]
    : preprocessRequest;
}
