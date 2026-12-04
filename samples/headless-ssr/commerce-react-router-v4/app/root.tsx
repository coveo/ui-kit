import type {ReactNode} from 'react';
import {Links, Meta, Outlet, Scripts, ScrollRestoration, useRouteLoaderData} from 'react-router';
import externalCartService from '@/external-services/external-cart-service';
import {hasAnsweredAnalyticsConsent} from '@/lib/analytics-consent.server';
import {MOCK_API_URL_GLOBAL} from '@/lib/mock-api-url';
import {shouldRevalidateRoot} from '@/lib/revalidation';
import type {Route} from './+types/root';
import AnalyticsConsentBanner from './components/analytics-consent-banner';
import Header from './components/header';

export const meta: Route.MetaFunction = () => {
  return [
    {title: 'Coveo Commerce SSR + React Router'},
    {
      name: 'description',
      content: 'Coveo Headless Commerce React SSR (Headless v4) + React Router',
    },
  ];
};

export const loader = async ({request}: Route.LoaderArgs) => {
  return {
    totalItemsInCart: await externalCartService.getTotalCount(request),
    hasAnsweredAnalyticsConsent: hasAnsweredAnalyticsConsent(request),
    // Used internally in https://github.com/coveo/ui-kit for testing purposes, not needed in your own implementation.
    mockApiUrl: process.env.MOCK_API_URL,
  };
};

export const shouldRevalidate = shouldRevalidateRoot;

export function Layout({children}: {children: ReactNode}) {
  const rootData = useRouteLoaderData<typeof loader>('root');

  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <Meta />
        <Links />
        {/*
          Used internally in https://github.com/coveo/ui-kit for testing purposes,
          not needed in your own implementation. Hands the mock API server URL to
          the browser at runtime so the commerce engine can route client-side calls
          through it. Runs before the app bundle, which is when the engine
          configuration is evaluated.
        */}
        {rootData?.mockApiUrl && (
          <script
            dangerouslySetInnerHTML={{
              __html: `window[${JSON.stringify(MOCK_API_URL_GLOBAL)}]=${JSON.stringify(rootData.mockApiUrl)}`,
            }}
          />
        )}
      </head>
      <body>
        {rootData && !rootData.hasAnsweredAnalyticsConsent && <AnalyticsConsentBanner />}
        <Header totalItemsInCart={rootData?.totalItemsInCart ?? 0} />
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  return <Outlet />;
}
