import type {ConverseRequestModel} from './unified-endpoint-types.js';
import {
  isSuccessResponse,
  readActionInFlightConflict,
  readCatalogNotSupported,
  readErrorCode,
  readRejectionBody,
  isTransientStatus,
  transformError,
  type ActionInFlightConflict,
} from '@/src/internal/api/protocol/error-handling.js';
import {
  getOrganizationEndpoint,
  type PlatformEnvironment,
} from '@/src/internal/api/organization-endpoint.js';

const ACTION_IN_FLIGHT_ERROR =
  'Conflict: Another request is still being processed for this session.';

const createCallUnifiedEndpoint = (): UnifiedEndpointClient['call'] => {
  return async (
    agentInput: ConverseRequestModel,
    configuration: UnifiedEndpointClientConfiguration,
    options?: UnifiedEndpointCallOptions
  ): Promise<UnifiedEndpointClientResult> => {
    try {
      const {organizationId, environment, accessToken, endpoint} = configuration;

      if (!accessToken) {
        return {
          success: false,
          unsent: true,
          error:
            'Configuration error: Access token is not set. Please configure your access token.',
        };
      }

      // When `endpoint` is provided it is the exact URL to POST to (append
      // nothing). When absent, derive the org host and append the fixed
      // converse path — which requires a non-empty org id.
      let url: string;
      if (endpoint) {
        url = endpoint;
      } else {
        if (!organizationId) {
          return {
            success: false,
            unsent: true,
            error:
              'Configuration error: Organization ID is not set. Please configure your organization ID.',
          };
        }

        const organizationEndpoint = getOrganizationEndpoint(organizationId, {environment});
        url = organizationEndpoint + '/api/preview/organizations/' + organizationId + '/converse';
      }

      const init: RequestInit = {
        method: 'POST',
        signal: options?.signal,
        ...(options?.keepalive && {keepalive: true}),
        body: JSON.stringify(agentInput),
        headers: {
          'Content-Type': 'application/json',
          Accept: 'text/event-stream, application/json;q=0.9',
          Authorization: `Bearer ${accessToken}`,
        },
      };
      // Throws here, outside the transient catch, for a malformed URL or header, which no retry fixes.
      new Request(url, init);
      let response: Response;
      try {
        response = await fetch(url, init);
      } catch (error) {
        // What `fetch` throws, short of an abort, means the request never got an answer. An abort may
        // carry its own reason, or be a timeout, so the signal says whether it was one.
        if (options?.signal?.aborted || isAbortError(error)) {
          return {success: false, error: transformError(error)};
        }
        return {success: false, error: transformError(error), transient: true};
      }

      if (!isSuccessResponse(response)) {
        const {status} = response;
        const body = await readRejectionBody(response);
        const errorCode = readErrorCode(body);
        const rejection = {
          success: false as const,
          status,
          ...(errorCode !== undefined && {errorCode}),
        };
        const conflict = readActionInFlightConflict(status, body);
        if (conflict) {
          return {...rejection, error: ACTION_IN_FLIGHT_ERROR, conflict};
        }
        const catalogNotSupported = readCatalogNotSupported(status, body);
        if (catalogNotSupported) {
          return {...rejection, error: catalogNotSupported};
        }
        return {
          ...rejection,
          error: transformError(response),
          ...(isTransientStatus(status) && {transient: true as const}),
        };
      }

      if (!response.body) {
        return {
          success: false,
          error: 'Unified endpoint request failed: empty stream response body.',
        };
      }

      return {
        success: true,
        data: {
          stream: response.body,
        },
      };
    } catch (error) {
      return {success: false, error: transformError(error)};
    }
  };
};

function isAbortError(error: unknown): boolean {
  return (error instanceof Error || error instanceof DOMException) && error.name === 'AbortError';
}

export const createUnifiedEndpointClient = (): UnifiedEndpointClient => {
  return {
    call: createCallUnifiedEndpoint(),
  };
};

interface UnifiedEndpointClientConfiguration {
  organizationId?: string;
  environment?: PlatformEnvironment;
  accessToken?: string;
  endpoint?: string;
}

interface UnifiedEndpointCallOptions {
  signal?: AbortSignal;
  /** Lets the request outlive the document that sent it, as Relay sends its events (ADR-021). */
  keepalive?: boolean;
}

interface UnifiedEndpointResponse {
  stream: ReadableStream<Uint8Array>;
}

type UnifiedEndpointClientResult =
  | {
      success: true;
      data: UnifiedEndpointResponse;
    }
  | {
      success: false;
      error: string;
      conflict?: ActionInFlightConflict;
      /** The HTTP status, when the endpoint answered with an error. */
      status?: number;
      /** The `errorCode` of that answer's JSON body, when it has a non-empty string one. */
      errorCode?: string;
      /** Set when the request was never sent, such as for a configuration error. */
      unsent?: true;
      /** Set for a network error, a `429`, `502`, `503` or `504`. */
      transient?: true;
    };

export interface UnifiedEndpointClient {
  call: (
    agentInput: ConverseRequestModel,
    configuration: UnifiedEndpointClientConfiguration,
    options?: UnifiedEndpointCallOptions
  ) => Promise<UnifiedEndpointClientResult>;
}
