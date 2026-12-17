import {useEffect, useRef, type MouseEvent} from 'react';
import type {LinkedProduct} from '../../a2ui/product-link.js';
import {safeHref} from '../../a2ui/safe-href.js';
import {AddToCartControl} from '../../cart/AddToCartControl/AddToCartControl.js';
import {formatConfiguredPrice as formatPrice} from '../../context/format-configured-price.js';
import {usePageActions} from '../../context/page-actions.js';
import type {ProductVisit} from './product-route.js';
import styles from './ProductPage.module.css';

interface ProductPageProps {
  visit: ProductVisit;
  /** The product as its link showed it; `undefined` when this page has never seen it. */
  product: LinkedProduct | undefined;
  conversationHref: string;
  onShowConversation(): void;
}

/**
 * The sample's product page, which stands in for the store's: the product as the link that opened
 * it showed it, with an add-to-cart control and a link to its web page. It sends `productView` once
 * per visit, and `updateCart` with each change its control sends to the cart. The heading takes the
 * focus, as the page replaces the conversation.
 */
export function ProductPage({
  visit,
  product,
  conversationHref,
  onShowConversation,
}: ProductPageProps) {
  const pageActions = usePageActions();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const viewedVisit = useRef<number | undefined>(undefined);
  const {productView} = pageActions;

  useEffect(() => {
    headingRef.current?.focus();
  }, [visit.id]);

  useEffect(() => {
    if (product && viewedVisit.current !== visit.id) {
      viewedVisit.current = visit.id;
      productView(product);
    }
  });

  const backLink = (
    <a
      className={styles.back}
      href={conversationHref}
      onClick={(event: MouseEvent) => {
        if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
          event.preventDefault();
          onShowConversation();
        }
      }}
    >
      ← Back to the conversation
    </a>
  );

  if (!product) {
    return (
      <div className={styles.page}>
        {backLink}
        <h1 ref={headingRef} className={styles.name} tabIndex={-1}>
          Product not found
        </h1>
        <p className={styles.description}>
          This page shows the products opened from the conversation or the cart.
        </p>
      </div>
    );
  }

  const {productId, name = productId, brand, price, imageUrl, description, clickUri} = product;
  const webHref = safeHref(clickUri);

  return (
    <div className={styles.page}>
      {backLink}
      <article className={styles.product} aria-labelledby={`product-page-${visit.id}`}>
        {imageUrl ? (
          <img className={styles.image} src={imageUrl} alt={name} />
        ) : (
          <div className={styles.image} aria-label="No image available" />
        )}
        <div className={styles.details}>
          {brand && <p className={styles.brand}>{brand}</p>}
          <h1
            ref={headingRef}
            id={`product-page-${visit.id}`}
            className={styles.name}
            tabIndex={-1}
          >
            {name}
          </h1>
          {price !== undefined && <p className={styles.price}>{formatPrice(price)}</p>}
          {description && <p className={styles.description}>{description}</p>}
          <AddToCartControl
            product={{productId, name, imageUrl, clickUri, unitPrice: price}}
            onCartChange={(change) => pageActions.updateCart(product, change)}
          />
          {webHref && (
            <a className={styles.webLink} href={webHref} target="_blank" rel="noopener noreferrer">
              View on the store
            </a>
          )}
        </div>
      </article>
    </div>
  );
}
