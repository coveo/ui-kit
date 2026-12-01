import type {CartItem} from '@coveo/headless-react/ssr-commerce-next';
import type {ExternalCartItem} from '@/external-services/external-cart-service';

export const toCoveoCartItem = (item: ExternalCartItem): CartItem => {
  return {
    productId: item.uniqueId,
    name: item.productName,
    price: item.pricePerUnit,
    quantity: item.totalQuantity,
  };
};
