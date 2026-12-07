/**
 * This module is meant to simulate an API that interacts with localization context managed through an
 * external system: the language, country and currency of the storefront the visitor shops in.
 *
 * For the sake of simplicity, the visitor's choice lives in a cookie of their browser, and
 * `setContextInformation()` returns the `Set-Cookie` header that stores it. In a real storefront, these
 * functions call the system that keeps the visitor's preferences.
 */
import {readCookie, serializeCookie} from '@/lib/cookies.server';

type ExternalContextInformation = {
  language: string;
  country: string;
  currency: string;
};

const CONTEXT_COOKIE_NAME = 'external_context';
const ONE_YEAR_IN_SECONDS = 60 * 60 * 24 * 365;

async function getContextInformation(
  request: Request
): Promise<ExternalContextInformation | undefined> {
  const [language, country, currency] = readCookie(request, CONTEXT_COOKIE_NAME)?.split('-') ?? [];
  return language && country && currency ? {language, country, currency} : undefined;
}

async function setContextInformation({language, country, currency}: ExternalContextInformation) {
  return serializeCookie(CONTEXT_COOKIE_NAME, `${language}-${country}-${currency}`, {
    maxAge: ONE_YEAR_IN_SECONDS,
    httpOnly: true,
  });
}

const externalContextService = {getContextInformation, setContextInformation};
export default externalContextService;
