import type {ContextOptions} from '@coveo/headless-react/ssr-commerce-next';

export type StorefrontContext = Pick<ContextOptions, 'language' | 'country' | 'currency'>;

/**
 * The storefront associations of the sample organization: the languages, countries and currencies for
 * which its catalog is configured. The first one is the default.
 */
export const storefrontContexts: StorefrontContext[] = [
  {language: 'en', country: 'US', currency: 'USD'},
  {language: 'en', country: 'CA', currency: 'CAD'},
  {language: 'fr', country: 'CA', currency: 'CAD'},
  {language: 'en', country: 'GB', currency: 'GBP'},
];

export function toStorefrontKey({
  language,
  country,
  currency,
}: {
  language: string;
  country: string;
  currency: string;
}) {
  return `${language}-${country}-${currency}`;
}

export function findStorefrontContext(key: string) {
  return storefrontContexts.find((context) => toStorefrontKey(context) === key);
}
