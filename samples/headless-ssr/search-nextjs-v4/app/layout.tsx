import {cookies} from 'next/headers';
import type {ReactNode} from 'react';
import AnalyticsConsentBanner from '@/components/analytics-consent-banner';
import {ANALYTICS_CONSENT_COOKIE_NAME} from '@/lib/analytics-consent';
import {MOCK_API_URL_GLOBAL} from '@/lib/mock-api-url';

export const metadata = {
  title: 'Headless SSR search examples',
  description:
    'Server-side rendered search pages built with the Coveo Headless v4 SSR API and Next.js',
};

export default async function RootLayout({children}: {children: ReactNode}) {
  const hasAnswered = (await cookies()).has(ANALYTICS_CONSENT_COOKIE_NAME);
  const mockApiUrl = process.env.MOCK_API_URL;

  return (
    <html lang="en">
      <body>
        {/*
          Used internally in https://github.com/coveo/ui-kit for testing purposes,
          not needed in your own implementation. Hands the mock API server URL to
          the browser at runtime so the search engine can route client-side calls
          through it. Runs before the app bundle, which is when the engine
          configuration is evaluated.
        */}
        {mockApiUrl && (
          <script
            dangerouslySetInnerHTML={{
              __html: `window[${JSON.stringify(MOCK_API_URL_GLOBAL)}]=${JSON.stringify(mockApiUrl)}`,
            }}
          />
        )}
        {!hasAnswered && <AnalyticsConsentBanner />}
        <main>{children}</main>
      </body>
    </html>
  );
}
