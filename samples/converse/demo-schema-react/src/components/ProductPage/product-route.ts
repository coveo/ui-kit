import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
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

/** Whether the browser's address shows a product's page, such as one Back or Forward moved to. */
export function showsProductPage(): boolean {
  return productIdOf(window.location.href) !== undefined;
}

function visitOf(href: string): ProductVisit | undefined {
  const productId = productIdOf(href);
  return productId === undefined ? undefined : {id: ++visitCount, productId};
}

const CONVERSATION_STATE = 'converseConversationState';

/**
 * The history state of the conversation that a product page's entry keeps, such as the search it
 * showed, `null` when there is none.
 */
function conversationStateOf(href: string, state: unknown): unknown {
  if (productIdOf(href) === undefined) {
    return state ?? null;
  }
  return (state as Record<string, unknown> | null)?.[CONVERSATION_STATE] ?? null;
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

interface ProductRouteOptions {
  /** Focuses the conversation, when the element that had the focus in it is gone. */
  focusConversation?(): void;
}

/** Whether no element holds the focus, as when the focused one was removed. */
function focusLost() {
  return document.activeElement === null || document.activeElement === document.body;
}

/**
 * The page the address shows: a product's page at `?product=<id>`, or the conversation. Showing a
 * product's page or the conversation adds a browser history entry, so Back and Forward move
 * between them, and each move is a new visit. Opening the page already shown does nothing. A
 * product page's entry keeps the conversation's history state, such as the search it showed, and
 * the conversation's new entry gets it back.
 *
 * Coming back to the conversation returns the focus, when no element holds it, to the element that
 * had it as a product's page replaced the conversation, such as the product's link, or, when that
 * element is gone, to `focusConversation`. An element that took the focus, such as a conversation
 * opened from the drawer, keeps it.
 */
export function useProductRoute(
  snapshots: ProductSnapshots,
  {focusConversation}: ProductRouteOptions = {}
) {
  const [visit, setVisit] = useState(() => visitOf(window.location.href));
  const shownVisit = useRef(visit);
  // The element that had the focus as a product's page replaced the conversation.
  const opener = useRef<Element | null>(null);

  const show = useCallback((next: ProductVisit | undefined) => {
    if (next !== undefined && shownVisit.current === undefined) {
      opener.current = document.activeElement;
    }
    shownVisit.current = next;
    setVisit(next);
  }, []);

  const renderedVisit = useRef(visit);
  useEffect(() => {
    const returned = renderedVisit.current !== undefined && visit === undefined;
    renderedVisit.current = visit;
    if (!returned) {
      return;
    }
    const element = opener.current;
    opener.current = null;
    if (!focusLost()) {
      return;
    }
    if (element instanceof HTMLElement && element !== document.body && element.isConnected) {
      element.focus({preventScroll: true});
    } else {
      focusConversation?.();
    }
  }, [visit, focusConversation]);

  useEffect(() => {
    const onPopState = () => show(visitOf(window.location.href));
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [show]);

  const pages = useMemo<ProductPages>(
    () => ({
      href: (productId) => hrefOf(productId),
      keep: (product) => snapshots.keep(product),
      open(product) {
        snapshots.keep(product);
        if (productIdOf(window.location.href) === product.productId) {
          return;
        }
        const conversationState = conversationStateOf(window.location.href, window.history.state);
        window.history.pushState(
          {[CONVERSATION_STATE]: conversationState},
          '',
          hrefOf(product.productId)
        );
        show({id: ++visitCount, productId: product.productId});
      },
    }),
    [snapshots, show]
  );

  const showConversation = useCallback(() => {
    if (productIdOf(window.location.href) !== undefined) {
      const conversationState = conversationStateOf(window.location.href, window.history.state);
      window.history.pushState(conversationState, '', hrefOf());
    }
    show(undefined);
  }, [show]);

  return {visit, pages, conversationHref: hrefOf(), showConversation};
}
