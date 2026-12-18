/**
 * Layer 1: API Client - Error Handling Utilities
 *
 * Transforms HTTP and API errors into user-friendly error messages
 * for state mutations. Never throws exceptions - returns error strings
 * that can be dispatched to state.
 */

/**
 * Transform any error into a user-friendly error message string
 * suitable for storing in state via error mutations.
 *
 * @param error - The error to transform (unknown type from catch blocks)
 * @returns A human-readable error message string
 */
export function transformError(error: unknown): string {
  // Network errors or fetch failures
  if (error instanceof TypeError && error.message.includes('fetch')) {
    return 'Network error: Unable to connect to the server. Please check your internet connection.';
  }

  // HTTP Response errors with status codes
  if (error instanceof Response) {
    return transformHttpError(error.status, error.statusText);
  }

  // Error objects with message
  if (error instanceof Error) {
    return error.message;
  }

  // Fallback for unknown error types
  return 'An unexpected error occurred. Please try again.';
}

/**
 * Transform HTTP status codes into user-friendly error messages
 *
 * @param status - HTTP status code
 * @param statusText - HTTP status text
 * @returns A human-readable error message
 */
function transformHttpError(status: number, statusText: string): string {
  switch (status) {
    case 401:
      return 'Authentication failed: Invalid or expired access token. Please check your credentials.';

    case 403:
      return 'Access denied: You do not have permission to access this resource.';

    case 400:
      return 'Bad request: The search query or parameters are invalid. Please check your input.';

    case 404:
      return 'Not found: The requested resource does not exist. Please verify your organization ID.';

    case 409:
      return 'Conflict: The request conflicts with the current session state.';

    case 429:
      return 'Rate limit exceeded: Too many requests. Please wait a moment and try again.';

    case 500:
    case 502:
    case 503:
    case 504:
      return 'Server error: The Coveo platform is experiencing issues. Please try again later.';

    default:
      return `HTTP ${status}: ${statusText}`;
  }
}

/**
 * Checks if a response is successful (2xx status code)
 *
 * @param response - Fetch Response object
 * @returns true if response is successful
 */
export function isSuccessResponse(response: Response): boolean {
  return response.ok && response.status >= 200 && response.status < 300;
}

export interface ActionInFlightConflict {
  inFlightSequence?: number;
}

// A stalled body would hold the failure, and the retry budget that waits on it.
const REJECTION_BODY_TIMEOUT_MS = 2_000;

/**
 * The JSON object in the body of a response that rejected a request. A body can be read only
 * once, so the client reads it here and passes it to `readErrorCode`, `readActionInFlightConflict`
 * and `readCatalogNotSupported`. Never throws: any other body, or one still unread after
 * {@link REJECTION_BODY_TIMEOUT_MS}, which is cancelled, is `undefined`.
 */
export async function readRejectionBody(
  response: Response
): Promise<Record<string, unknown> | undefined> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    // Throws on a body already locked, such as by a fetch wrapper.
    const reader = response.body?.getReader();
    if (!reader) {
      return undefined;
    }
    let timedOut = false;
    timer = setTimeout(() => {
      timedOut = true;
      reader.cancel().catch(() => {});
    }, REJECTION_BODY_TIMEOUT_MS);
    const decoder = new TextDecoder();
    let text = '';
    for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
      text += decoder.decode(chunk.value, {stream: true});
    }
    const body: unknown = timedOut ? undefined : JSON.parse(text + decoder.decode());
    return typeof body === 'object' && body !== null
      ? (body as Record<string, unknown>)
      : undefined;
  } catch {
    return undefined;
  } finally {
    clearTimeout(timer);
  }
}

/** The rejection body's `errorCode`, when it is a non-empty string. */
export function readErrorCode(body: Record<string, unknown> | undefined): string | undefined {
  const errorCode = body?.['errorCode'];
  return typeof errorCode === 'string' && errorCode ? errorCode : undefined;
}

/**
 * The `httpStatus` and `errorCode` of a call the endpoint rejected before streaming, without the
 * keys it lacks: neither for a call that got no answer.
 */
export function rejectionOf({status, errorCode}: {status?: number; errorCode?: string}): {
  httpStatus?: number;
  errorCode?: string;
} {
  return {
    ...(status !== undefined && {httpStatus: status}),
    ...(errorCode !== undefined && {errorCode}),
  };
}

// A 409 with another `errorCode`, or an unreadable body, is not a conflict.
export function readActionInFlightConflict(
  status: number,
  body: Record<string, unknown> | undefined
): ActionInFlightConflict | undefined {
  if (status !== 409 || body?.['errorCode'] !== 'AGENT:ACTION_IN_FLIGHT') {
    return undefined;
  }

  const {inFlightSequence} = body;
  const conflict: ActionInFlightConflict = {};
  if (typeof inFlightSequence === 'number' && Number.isFinite(inFlightSequence)) {
    conflict.inFlightSequence = inFlightSequence;
  }
  return conflict;
}

/**
 * The error of a `400` that refuses the declared catalog ID, with the endpoint's message, which
 * names the schema version it serves. Any other answer is `undefined`.
 */
export function readCatalogNotSupported(
  status: number,
  body: Record<string, unknown> | undefined
): string | undefined {
  if (status !== 400 || body?.['errorCode'] !== 'AGENT:CATALOG_NOT_SUPPORTED') {
    return undefined;
  }
  const {message} = body;
  const detail = typeof message === 'string' && message.trim() ? ` ${message.trim()}` : '';
  return `Catalog not supported: the endpoint refused the declared catalogId.${detail}`;
}

const TRANSIENT_STATUSES = new Set([429, 502, 503, 504]);

/** A `429`, `502`, `503` or `504`: a request worth retrying shortly. */
export function isTransientStatus(status: number): boolean {
  return TRANSIENT_STATUSES.has(status);
}
