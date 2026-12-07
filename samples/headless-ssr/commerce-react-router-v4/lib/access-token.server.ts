import engineConfig from './commerce-engine-config';

/**
 * Returns the access token of a page request, which the page passes to `fetchStaticState()`. It takes
 * precedence over the token of the engine configuration, and the static state hands it to the browser.
 *
 * This sample returns the token of the engine configuration (`lib/commerce-engine-config.ts`). With
 * search token authentication, generate a token for the visitor here instead (see
 * https://docs.coveo.com/en/56/): it is sent to the browser, so use a short-lived search token, never
 * an API key with more privileges.
 */
export function getAccessToken() {
  return engineConfig.configuration.accessToken;
}
