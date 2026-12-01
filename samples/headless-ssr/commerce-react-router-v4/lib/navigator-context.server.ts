import {
  buildNavigatorContext,
  CLIENT_ID_COOKIE_NAME,
} from '@coveo/headless-react/ssr-commerce-next';
import {hasAnalyticsConsent} from './analytics-consent.server';
import {readCookie, serializeCookie} from './cookies.server';

const ONE_YEAR_IN_SECONDS = 60 * 60 * 24 * 365;
// A version 1 to 8 UUID, as `buildNavigatorContext()` and Coveo's browser libraries require: a client ID they
// would reject must not stay in the cookie, or the visitor would never be tracked.
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * The domain on which this sample stores and removes the `coveo_visitorId` cookie: a browser removes a
 * cookie only on the domain it was stored on. Unset, the cookie belongs to the current host. Coveo's
 * browser libraries store it on the site's registrable domain (`example.com`, not `www.example.com`),
 * so on a site that spans subdomains, or that also runs those libraries, set it to that domain, from
 * your configuration.
 */
const CLIENT_ID_COOKIE_DOMAIN: string | undefined = undefined;

/**
 * Builds the navigator context of a page request: the visitor's browser as Coveo should see it. It
 * also returns the headers that the page response must carry.
 *
 * A visitor who agreed to analytics keeps the client ID of the `coveo_visitorId` cookie, or gets a new
 * one stored in that cookie, so that the requests of the server and of the browser report the same
 * visitor. A visitor who has not agreed gets no client ID, and loses the cookie: the page then sends
 * Coveo no analytics, from the server or from the browser.
 */
export function getNavigatorContext(request: Request, url: URL) {
  const headers = new Headers();
  const cookieClientId = readCookie(request, CLIENT_ID_COOKIE_NAME);
  let clientId: string | null = null;

  if (hasAnalyticsConsent(request)) {
    clientId =
      cookieClientId && UUID_PATTERN.test(cookieClientId) ? cookieClientId : crypto.randomUUID();
    headers.append(
      'Set-Cookie',
      serializeCookie(CLIENT_ID_COOKIE_NAME, clientId, {
        maxAge: ONE_YEAR_IN_SECONDS,
        domain: CLIENT_ID_COOKIE_DOMAIN,
      })
    );
  } else if (cookieClientId !== undefined) {
    headers.append(
      'Set-Cookie',
      serializeCookie(CLIENT_ID_COOKIE_NAME, '', {maxAge: 0, domain: CLIENT_ID_COOKIE_DOMAIN})
    );
  }

  const navigatorContext = buildNavigatorContext({
    headers: request.headers,
    location: url.href,
    clientId,
  });

  return {navigatorContext, headers};
}
