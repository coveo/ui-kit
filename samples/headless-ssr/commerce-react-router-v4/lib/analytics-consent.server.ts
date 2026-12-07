import {readCookie, serializeCookie} from './cookies.server';

/**
 * The cookie in which this sample remembers the visitor's answer to the analytics banner: `granted` or
 * `denied`. It stands for your consent tool, which keeps the answer in its own cookie.
 */
const ANALYTICS_CONSENT_COOKIE_NAME = 'analytics_consent';
const ONE_YEAR_IN_SECONDS = 60 * 60 * 24 * 365;

/**
 * Whether the visitor agreed to analytics. Replace this with a check of your consent tool, and follow
 * the privacy laws that apply to your site: see https://docs.coveo.com/en/3348/.
 */
export function hasAnalyticsConsent(request: Request) {
  return readCookie(request, ANALYTICS_CONSENT_COOKIE_NAME) === 'granted';
}

export function hasAnsweredAnalyticsConsent(request: Request) {
  return readCookie(request, ANALYTICS_CONSENT_COOKIE_NAME) !== undefined;
}

/**
 * Returns the `Set-Cookie` header that stores the visitor's answer to the analytics banner.
 */
export function serializeAnalyticsConsent(consent: 'granted' | 'denied') {
  return serializeCookie(ANALYTICS_CONSENT_COOKIE_NAME, consent, {maxAge: ONE_YEAR_IN_SECONDS});
}
