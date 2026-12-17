import {createContext, useContext, type MouseEvent} from 'react';
import type {BadgePlacement, Product, ProductChild} from '@coveo/converse-schema';
import {openHandlers} from './analytics-actions.js';

/** What a product's link shows of the product, which its page shows too. */
export interface LinkedProduct {
  productId: string;
  name?: string;
  brand?: string;
  /** The price shown, `undefined` when the product has none. */
  price?: number;
  /** The regular price, when the price shown is a promotion below it. */
  originalPrice?: number;
  imageUrl?: string;
  description?: string;
  clickUri?: string;
  /** Out of 5. */
  rating?: number;
  inStock?: boolean;
  /** The product's deepest category, from the root down. */
  category?: string[];
  color?: string;
  badges?: BadgePlacement[];
  /** The products of its group, itself included, the producer's product first. */
  variants?: LinkedProduct[];
  /** How many products its group holds, `variants` and the others. */
  variantCount?: number;
}

/** The price a product shows: its promotion, when below its price. */
export function shownPrice({ec_price: price, ec_promo_price: promo}: ProductChild) {
  return promo !== undefined && (price === undefined || promo < price) ? promo : price;
}

/**
 * What a link shows of a product: `price` is the price the component shows. Every field is set,
 * `undefined` when the product has none, so that keeping it replaces what was kept for the
 * product (see `ProductPages.keep`).
 */
export function linkedProduct(
  product: Product | ProductChild,
  price: number | undefined
): LinkedProduct {
  const group = 'children' in product ? product : undefined;
  const variants = group?.children?.length
    ? group.children.map((child) => linkedProduct(child, shownPrice(child)))
    : undefined;
  return {
    productId: product.permanentid,
    name: product.ec_name,
    brand: product.ec_brand,
    price,
    originalPrice:
      price !== undefined && product.ec_price !== undefined && price < product.ec_price
        ? product.ec_price
        : undefined,
    imageUrl: product.ec_images?.[0],
    description: product.ec_description ?? product.ec_shortdesc,
    clickUri: product.clickUri,
    rating: product.ec_rating ?? undefined,
    inStock: product.ec_in_stock,
    category: deepestCategory(product.ec_category),
    color: product.ec_color,
    badges: product.badgePlacements,
    variants,
    variantCount: variants && Math.max(group?.totalNumberOfChildren ?? 0, variants.length),
  };
}

/** The deepest of the category paths a product lists, such as `Water Sports|Wetsuits`. */
function deepestCategory(paths: string[] | undefined): string[] | undefined {
  const deepest = paths
    ?.map((path) => path.split('|'))
    .reduce<string[] | undefined>(
      (found, path) => (found === undefined || path.length > found.length ? path : found),
      undefined
    );
  return deepest?.length ? deepest : undefined;
}

/** The app's product pages, which a product's link opens. */
export interface ProductPages {
  /** The URL of the product's page. */
  href(productId: string): string;
  /**
   * Keeps what the link shows of the product, so that its page shows it, in another tab too. A
   * field the link sets, even to `undefined`, replaces what was kept; a field it leaves out, as a
   * cart line leaves out the brand, keeps what an earlier link showed.
   */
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
