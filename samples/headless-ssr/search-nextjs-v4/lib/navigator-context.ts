import {buildNavigatorContext} from '@coveo/headless/ssr-next';
import {headers} from 'next/headers';

/**
 * Builds the navigator context of the current request: the visitor's browser as Coveo should see it.
 *
 * The proxy (`proxy.ts`) forwards the page URL and, for a visitor who agreed to analytics, the client
 * ID as request headers, because Next.js does not expose them to server components. Without a client
 * ID, the page sends no analytics, on the server and in the browser after hydration.
 */
export async function getNavigatorContext() {
  const requestHeaders = await headers();
  return buildNavigatorContext({
    headers: requestHeaders,
    location: requestHeaders.get('x-href'),
    clientId: requestHeaders.get('x-coveo-client-id'),
  });
}
