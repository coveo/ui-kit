import {data} from 'react-router';
import externalCartService from '@/external-services/external-cart-service';
import type {Route} from './+types/cart.purchase';

export const action = async ({request}: Route.ActionArgs) => {
  const {purchase, setCookie} = await externalCartService.purchase(request);

  return data(purchase, {headers: {'Set-Cookie': setCookie}});
};
