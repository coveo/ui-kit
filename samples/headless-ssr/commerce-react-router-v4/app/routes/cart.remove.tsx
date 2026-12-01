import {data} from 'react-router';
import externalCartService from '@/external-services/external-cart-service';
import type {Route} from './+types/cart.remove';

export const action = async ({request}: Route.ActionArgs) => {
  const uniqueId = (await request.formData()).get('uniqueId');

  if (typeof uniqueId !== 'string') {
    throw data('Invalid cart item', {status: 400});
  }

  const {item, setCookie} = await externalCartService.removeItem(request, uniqueId);

  return data(item, {headers: {'Set-Cookie': setCookie}});
};
