import {createContext, useContext, type MouseEvent} from 'react';
import type {Product} from '@coveo/converse-schema';
import {openHandlers} from './analytics-actions.js';

/** What a product's link shows of the product, which its page shows too. */
export interface LinkedProduct {
  productId: string;
  name?: string;
  brand?: string;
  /** The price shown, `undefined` when the product has none. */
  price?: number;
  imageUrl?: string;
  description?: string;
  clickUri?: string;
}

/** What a link shows of a product: `price` is the price the component shows. */
export function linkedProduct(product: Product, price: number | undefined): LinkedProduct {
  return {
    productId: product.permanentid,
    name: product.ec_name,
    brand: product.ec_brand,
    price,
    imageUrl: product.ec_images?.[0],
    description: product.ec_description ?? product.ec_shortdesc,
    clickUri: product.clickUri,
  };
}

/** The app's product pages, which a product's link opens. */
export interface ProductPages {
  /** The URL of the product's page. */
  href(productId: string): string;
  /** Keeps what the link shows of the product, so that its page shows it, in another tab too. */
  keep(product: LinkedProduct): void;
  /** Shows the product's page in this tab, without reloading the app. */
  open(product: LinkedProduct): void;
}

/**
 * The app's product pages. Without them, as in a sample that has none, a product's link opens the
 * product's web page in a new tab.
 */
export const ProductPagesContext = createContext<ProductPages | null>(null);

export interface ProductLinkProps {
  href: string;
  target?: '_blank';
  rel?: string;
  onClick?: (event: MouseEvent) => void;
  onAuxClick?: (event: MouseEvent) => void;
  onContextMenu?: () => void;
}

/** Whether a click opens the link in this tab: a primary click without a modifier key. */
function opensHere(event: MouseEvent) {
  return (
    event.button === 0 &&
    !event.defaultPrevented &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  );
}

/**
 * Returns the props of a product's link: to the product's page in the app, or, when the app has no
 * product pages or the product no id, to `webHref` in a new tab. It returns `undefined` when there
 * is nothing to link to, to draw the product as plain text. `onOpen` is called whenever the shopper
 * opens the link, as with `openHandlers`. A click that opens the page in this tab shows it without
 * reloading the app; any other way of opening it, such as a middle click, opens its URL.
 */
export function useProductLink() {
  const pages = useContext(ProductPagesContext);

  return (
    product: LinkedProduct | undefined,
    webHref: string | undefined,
    onOpen?: () => void
  ): ProductLinkProps | undefined => {
    if (!pages || !product) {
      return webHref === undefined
        ? undefined
        : {
            href: webHref,
            target: '_blank',
            rel: 'noopener noreferrer',
            ...(onOpen && openHandlers(onOpen)),
          };
    }
    const handlers = openHandlers(() => {
      pages.keep(product);
      onOpen?.();
    });
    return {
      ...handlers,
      href: pages.href(product.productId),
      onClick: (event) => {
        handlers.onClick();
        if (opensHere(event)) {
          event.preventDefault();
          pages.open(product);
        }
      },
    };
  };
}
