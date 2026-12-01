'use client';

import {CLIENT_ID_COOKIE_NAME} from '@coveo/headless/ssr-next';
import {useRouter} from 'next/navigation';
import {
  ANALYTICS_CONSENT_COOKIE_NAME,
  CLIENT_ID_COOKIE_DOMAIN,
  SECURE_COOKIES,
} from '@/lib/analytics-consent';

const ONE_YEAR_IN_SECONDS = 60 * 60 * 24 * 365;

const setCookie = (name: string, value: string, domain?: string) => {
  const domainAttribute = domain ? `;domain=${domain}` : '';
  const secureAttribute = SECURE_COOKIES ? ';Secure' : '';
  // oxlint-disable-next-line no-document-cookie -- the Cookie Store API is not available in every browser
  document.cookie = `${name}=${value};path=/${domainAttribute};max-age=${ONE_YEAR_IN_SECONDS};SameSite=Lax${secureAttribute}`;
};

/**
 * Asks the visitor whether Coveo may collect analytics, and remembers the answer in a cookie that the
 * proxy (`proxy.ts`) reads. It stands for your consent tool.
 */
export default function AnalyticsConsentBanner() {
  const router = useRouter();

  const answer = (consent: 'granted' | 'denied') => {
    setCookie(ANALYTICS_CONSENT_COOKIE_NAME, consent);
    if (consent === 'granted') {
      // The refresh below sends several requests at once. Creating the client ID here gives them all
      // the same one, where the proxy would mint one per request.
      setCookie(CLIENT_ID_COOKIE_NAME, crypto.randomUUID(), CLIENT_ID_COOKIE_DOMAIN);
    }
    // Renders the page again on the server, so an accepted visitor is tracked from this page on.
    router.refresh();
  };

  return (
    <div role="region" aria-label="Analytics consent">
      <span>This site uses a cookie to measure how visitors search. </span>
      <button type="button" onClick={() => answer('granted')}>
        Accept analytics
      </button>
      <button type="button" onClick={() => answer('denied')}>
        Decline analytics
      </button>
    </div>
  );
}
