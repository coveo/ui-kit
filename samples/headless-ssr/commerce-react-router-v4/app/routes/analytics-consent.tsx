import {data} from 'react-router';
import {serializeAnalyticsConsent} from '@/lib/analytics-consent.server';
import type {Route} from './+types/analytics-consent';

export const action = async ({request}: Route.ActionArgs) => {
  const consent = (await request.formData()).get('consent') === 'granted' ? 'granted' : 'denied';

  // The pages run their loaders again once this action completes (see `lib/revalidation.ts`): from
  // then on, their navigator context gives a visitor who agreed a client ID.
  return data(consent, {headers: {'Set-Cookie': serializeAnalyticsConsent(consent)}});
};
