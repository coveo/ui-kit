import {data} from 'react-router';
import externalCartService from '@/external-services/external-cart-service';
import type {Route} from './+types/cart.add';

export const action = async ({request}: Route.ActionArgs) => {
  const formData = await request.formData();
  const uniqueId = formData.get('uniqueId');
  const productName = formData.get('productName');
  const pricePerUnit = Number(formData.get('pricePerUnit'));

  if (
    typeof uniqueId !== 'string' ||
    typeof productName !== 'string' ||
    Number.isNaN(pricePerUnit)
  ) {
    throw data('Invalid cart item', {status: 400});
  }

  const {item, setCookie} = await externalCartService.addItem(request, {
    uniqueId,
    productName,
    pricePerUnit,
  });

  return data(item, {headers: {'Set-Cookie': setCookie}});
};
