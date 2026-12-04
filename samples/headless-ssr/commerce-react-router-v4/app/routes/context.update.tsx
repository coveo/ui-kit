import {data} from 'react-router';
import externalContextService from '@/external-services/external-context-service';
import {findStorefrontContext} from '@/lib/storefront-contexts';
import type {Route} from './+types/context.update';

export const action = async ({request}: Route.ActionArgs) => {
  const storefrontContext = findStorefrontContext(
    String((await request.formData()).get('storefront'))
  );

  if (!storefrontContext) {
    throw data('Unknown storefront', {status: 400});
  }

  const setCookie = await externalContextService.setContextInformation(storefrontContext);

  return data(storefrontContext, {headers: {'Set-Cookie': setCookie}});
};
