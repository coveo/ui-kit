import type {HttpAgentFetchFn} from '@ag-ui/client';

const isAccessTokenRejected = (status: number) => status === 401 || status === 419;

/**
 * Creates the `fetch` function of a Search Agent `HttpAgent`.
 *
 * When the API rejects the access token of a request (HTTP 401 or 419), the function renews the
 * token with `renewAccessToken` and sends the request once more with the renewed token. It returns
 * the rejected response when the token cannot be renewed, and the response of the second request
 * otherwise.
 *
 * @param renewAccessToken - Renews the access token. Resolves with `null` when it cannot be renewed.
 */
export const createAgentFetch =
  (renewAccessToken: () => Promise<string | null>): HttpAgentFetchFn =>
  async (url, requestInit) => {
    const response = await fetch(url, requestInit);
    if (!isAccessTokenRejected(response.status)) {
      return response;
    }

    const accessToken = await renewAccessToken();
    if (!accessToken) {
      return response;
    }

    // An unread body keeps the connection of the rejected response open.
    await response.body?.cancel().catch(() => undefined);

    const headers = new Headers(requestInit.headers);
    headers.set('Authorization', `Bearer ${accessToken}`);
    return fetch(url, {...requestInit, headers});
  };
