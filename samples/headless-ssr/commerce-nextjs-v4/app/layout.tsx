import {cookies} from 'next/headers';
import type {ReactNode} from 'react';
import AnalyticsConsentBanner from '@/components/analytics-consent-banner';
import Header from '@/components/header';
import {ANALYTICS_CONSENT_COOKIE_NAME} from '@/lib/analytics-consent';
import './globals.css';

export const metadata = {
  title: 'Coveo Headless Commerce SSR (Next.js)',
  description: 'Commerce server-side rendering with Coveo Headless and the Next.js App Router',
  icons: {icon: '/favicon.svg'},
};

export default async function RootLayout({children}: {children: ReactNode}) {
  const hasAnswered = (await cookies()).has(ANALYTICS_CONSENT_COOKIE_NAME);

  return (
    <html lang="en">
      <body>
        <div className="Layout">
          <Header />
          {!hasAnswered && <AnalyticsConsentBanner />}
          <main className="Page">{children}</main>
        </div>
      </body>
    </html>
  );
}
