import {useCallback, useEffect, useMemo, useState} from 'react';
import type {ProductPages} from '../../a2ui/product-link.js';
import type {ProductSnapshots} from './product-snapshots.js';

const PRODUCT_PARAM = 'product';

/** A visit to a product's page. Each visit, even to the same product, has its own id. */
export interface ProductVisit {
  id: number;
  productId: string;
}

let visitCount = 0;

function productIdOf(href: string): string | undefined {
  return new URL(href).searchParams.get(PRODUCT_PARAM) || undefined;
}

function visitOf(href: string): ProductVisit | undefined {
  const productId = productIdOf(href);
  return productId === undefined ? undefined : {id: ++visitCount, productId};
}

/** The current address, showing the product's page, or the conversation without `productId`. */
function hrefOf(productId?: string): string {
  const url = new URL(window.location.href);
  if (productId === undefined) {
    url.searchParams.delete(PRODUCT_PARAM);
  } else {
    url.searchParams.set(PRODUCT_PARAM, productId);
  }
  return url.href;
}

/**
 * The page the address shows: a product's page at `?product=<id>`, or the conversation. Showing a
 * product's page or the conversation adds a browser history entry, so Back and Forward move
 * between them, and each move is a new visit. Opening the page already shown does nothing.
 */
export function useProductRoute(snapshots: ProductSnapshots) {
  const [visit, setVisit] = useState(() => visitOf(window.location.href));

  useEffect(() => {
    const onPopState = () => setVisit(visitOf(window.location.href));
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const pages = useMemo<ProductPages>(
    () => ({
      href: (productId) => hrefOf(productId),
      keep: (product) => snapshots.keep(product),
      open(product) {
        snapshots.keep(product);
        if (productIdOf(window.location.href) === product.productId) {
          return;
        }
        window.history.pushState(null, '', hrefOf(product.productId));
        setVisit({id: ++visitCount, productId: product.productId});
      },
    }),
    [snapshots]
  );

  const showConversation = useCallback(() => {
    if (productIdOf(window.location.href) !== undefined) {
      window.history.pushState(null, '', hrefOf());
    }
    setVisit(undefined);
  }, []);

  return {visit, pages, conversationHref: hrefOf(), showConversation};
}
