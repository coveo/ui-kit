import {getSampleCommerceEngineConfiguration} from '@coveo/headless-react/ssr-commerce-next';

/**
 * Returns the access token of a page request, which the page passes to `fetchStaticState()`. The
 * static state then hands it to the browser.
 *
 * This sample uses the public API key of the `searchuisamples` organization. With search token
 * authentication, generate a token for the visitor here instead (see https://docs.coveo.com/en/56/):
 * it is sent to the browser, so use a short-lived search token, never an API key with more privileges.
 */
export function getAccessToken() {
  return getSampleCommerceEngineConfiguration().accessToken;
}
