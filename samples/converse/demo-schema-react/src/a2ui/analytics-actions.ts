import {useContext, type MouseEvent} from 'react';
import type {ComponentContext} from '@a2ui/web_core';
import type {
  DocumentClickPayload,
  ProductClickPayload,
  UpdateCartPayload,
} from '@coveo/converse-schema';
import {ExpiredConversationContext} from './surface-controls.js';

/** A product as the shopper sees it, with the `analyticsRef` the producer wrote on it. */
export interface AnalyticsProduct {
  productId: string;
  name?: string;
  /** The price shown to the shopper, `undefined` when the product has none. */
  price: number | undefined;
  analyticsRef?: string;
}

/** A document the shopper opens, with the `analyticsRef` the producer wrote on it. */
export interface AnalyticsDocument {
  title: string;
  analyticsRef?: string;
}

/** A change the shopper makes to the cart from a product. */
export interface CartChange {
  operation: 'add' | 'remove';
  quantity: number;
}

/**
 * The analytics actions of a component: `productClick`, `updateCart` and `documentClick`. Each sends
 * the item's `analyticsRef` as the producer wrote it, which the sample never reads; the session
 * validates the payload against the component's contract. Call only the actions the component
 * declares. They are sent at once, in the event handler, so a click that navigates has started its
 * request. An expired conversation sends nothing.
 */
export function useAnalyticsActions(context: Pick<ComponentContext, 'dispatchAction'>) {
  const expired = useContext(ExpiredConversationContext);
  const send = (name: string, payload: Record<string, unknown>) => {
    if (!expired) {
      void context.dispatchAction({event: {name, context: payload}});
    }
  };

  return {
    /** `position` counts from 1 among the products the component renders. */
    productClick({productId, name, price, analyticsRef}: AnalyticsProduct, position: number) {
      const payload: ProductClickPayload = {
        productId,
        name,
        price: price ?? null,
        position,
        analyticsRef,
      };
      send('productClick', payload);
    },
    updateCart({productId, name, price, analyticsRef}: AnalyticsProduct, change: CartChange) {
      const payload: UpdateCartPayload = {
        productId,
        name,
        price: price ?? null,
        ...change,
        analyticsRef,
      };
      send('updateCart', payload);
    },
    documentClick({title, analyticsRef}: AnalyticsDocument, url: string) {
      const payload: DocumentClickPayload = {title, url, analyticsRef};
      send('documentClick', payload);
    },
  };
}

/**
 * The handlers of a link that call `onOpen` when the shopper opens it: a click, Enter, a middle
 * click, or its context menu, which can open it in a new tab. They let the link navigate and the
 * menu open.
 */
export function openHandlers(onOpen: () => void) {
  return {
    onClick: () => onOpen(),
    onAuxClick: (event: MouseEvent) => {
      if (event.button === 1) {
        onOpen();
      }
    },
    onContextMenu: () => onOpen(),
  };
}
