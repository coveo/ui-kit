import {useEffect, useId, useRef, useState, type MouseEvent} from 'react';
import {ProductBadges} from '../../a2ui/ProductBadges/ProductBadges.js';
import {useProductLink, type LinkedProduct} from '../../a2ui/product-link.js';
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
 * it showed it, its category, badges, rating, price, availability and the other products of its
 * group, with an add-to-cart control. It sends `productView` once per visit, and `updateCart` with
 * each change its control sends to the cart. The heading takes the focus, as the page replaces the
 * conversation.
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

  const {
    productId,
    name = productId,
    brand,
    price,
    originalPrice,
    imageUrl,
    description,
    clickUri,
    rating,
    inStock,
    category,
    badges,
  } = product;

  return (
    <div className={styles.page}>
      {backLink}
      <article className={styles.product} aria-labelledby={`product-page-${visit.id}`}>
        <div className={styles.media}>
          {imageUrl ? (
            <img className={styles.image} src={imageUrl} alt={name} />
          ) : (
            <div className={styles.image} aria-label="No image available" />
          )}
          <div className={styles.badges}>
            <ProductBadges placements={badges} />
          </div>
        </div>
        <div className={styles.details}>
          {category && <p className={styles.category}>{category.join(' › ')}</p>}
          {brand && <p className={styles.brand}>{brand}</p>}
          <h1
            ref={headingRef}
            id={`product-page-${visit.id}`}
            className={styles.name}
            tabIndex={-1}
          >
            {name}
          </h1>
          {rating !== undefined && <Rating rating={rating} />}
          {price !== undefined && (
            <p className={styles.price}>
              {formatPrice(price)}
              {originalPrice !== undefined && (
                <s className={styles.originalPrice}>
                  <span className={styles.visuallyHidden}>Regular price: </span>
                  {formatPrice(originalPrice)}
                </s>
              )}
            </p>
          )}
          {description && <p className={styles.description}>{description}</p>}
          {inStock !== undefined && (
            <p className={inStock ? styles.inStock : styles.outOfStock}>
              {inStock ? 'In stock' : 'Out of stock'}
            </p>
          )}
          <ProductVariants product={product} />
          <AddToCartControl
            product={{productId, name, imageUrl, clickUri, unitPrice: price}}
            onCartChange={(change) => pageActions.updateCart(product, change)}
          />
        </div>
      </article>
    </div>
  );
}

function Rating({rating}: {rating: number}) {
  const shown = Number(rating.toFixed(1));
  return (
    <p className={styles.rating} role="img" aria-label={`Rated ${shown} out of 5`}>
      ★ {shown} / 5
    </p>
  );
}

/**
 * The product's color, and the products of its group as links to their pages, the shown one
 * marked. A group's other products open as the product's links do, as another visit; the page
 * keeps the group for them. A product alone in its group shows its color only.
 */
function ProductVariants({product}: {product: LinkedProduct}) {
  const labelId = useId();
  const productLink = useProductLink();
  const {color, variants = [], variantCount = variants.length} = product;
  // A group can return fewer of its products than it holds, as few as the one shown.
  if (variants.length === 0 || variantCount < 2) {
    return color ? <p className={styles.color}>Color: {color}</p> : null;
  }
  const more = variantCount - variants.length;

  return (
    <div className={styles.variants}>
      <p id={labelId} className={styles.color}>
        {color ? `Color: ${color}` : 'Available in:'}
      </p>
      <ul className={styles.variantList} aria-labelledby={labelId}>
        {variants.map((variant) => {
          const shown = variant.productId === product.productId;
          const label = variant.color ?? variant.name ?? variant.productId;
          const link = productLink({...variant, variants, variantCount}, undefined);
          const content = <VariantSwatch imageUrl={variant.imageUrl} label={label} />;
          return (
            <li key={variant.productId}>
              {link ? (
                <a
                  className={`${styles.variant} ${shown ? styles.shownVariant : ''}`}
                  title={label}
                  aria-current={shown ? 'page' : undefined}
                  {...link}
                >
                  {content}
                </a>
              ) : (
                <span className={styles.variant}>{content}</span>
              )}
            </li>
          );
        })}
      </ul>
      {more > 0 && <p className={styles.moreVariants}>+{more} more</p>}
    </div>
  );
}

/** A variant's image, or its label when it has none or its image fails to load. */
function VariantSwatch({imageUrl, label}: {imageUrl?: string; label: string}) {
  const [failed, setFailed] = useState<string>();
  if (!imageUrl || failed === imageUrl) {
    return label;
  }
  return (
    <img
      className={styles.variantImage}
      src={imageUrl}
      alt={label}
      onError={() => setFailed(imageUrl)}
    />
  );
}
