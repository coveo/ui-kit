import {useFetcher} from 'react-router';

/**
 * Asks the visitor whether Coveo may collect analytics, and stores the answer through the
 * `/analytics-consent` action. It stands for your consent tool.
 */
export default function AnalyticsConsentBanner() {
  const fetcher = useFetcher();

  return (
    <section aria-label="Analytics consent">
      <fetcher.Form method="post" action="/analytics-consent">
        <span>This store uses a cookie to measure how visitors search and shop. </span>
        <button type="submit" name="consent" value="granted">
          Accept analytics
        </button>
        <button type="submit" name="consent" value="denied">
          Decline analytics
        </button>
      </fetcher.Form>
    </section>
  );
}
