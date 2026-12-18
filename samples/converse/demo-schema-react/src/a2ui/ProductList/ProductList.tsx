import {createComponentImplementation} from '@a2ui/react';
import {useContext} from 'react';
import type {ComponentContext} from '@a2ui/web_core';
import type {Product} from '@coveo/converse-schema';
import {ProductListPropsSchema} from '@coveo/converse-schema/zod3';
import {useAnalyticsActions, type AnalyticsProduct} from '../analytics-actions.js';
import {ProductCardActionsContext} from '../ProductCard/product-card-actions.js';
import {linkedProduct, useProductLink} from '../product-link.js';
import {ProductBadges} from '../ProductBadges/ProductBadges.js';
import {ProductChildren} from '../ProductChildren/ProductChildren.js';
import {usePromotedProduct} from '../ProductChildren/use-promoted-product.js';
import {productListTarget, resultsFocusTarget} from '../results-focus.js';
import {safeHref} from '../safe-href.js';
import {formatConfiguredPrice as formatPrice} from '../../context/format-configured-price.js';
import {resolveDisplayedPrice} from '../../context/displayed-price.js';
import priceStyles from '../product-price.module.css';
import styles from './ProductList.module.css';

function resolveProductImage(product: Product): string | null {
  const images = product.ec_images;
  if (Array.isArray(images) && images.length > 0) {
    return images[0];
  }
  return null;
}

interface ProductCardProps {
  product: Product;
  /** The product's position in the list, counted from 1. */
  position: number;
  context: Pick<ComponentContext, 'dispatchAction'>;
}

function ProductCard({product: listed, position, context}: ProductCardProps) {
  const [product, promote] = usePromotedProduct(listed);
  const imageUrl = resolveProductImage(product);
  const {ec_name: name, ec_brand: brand} = product;
  const {price, originalPrice} = resolveDisplayedPrice(product);
  const analytics = useAnalyticsActions(context);
  const shown: AnalyticsProduct = {
    productId: product.permanentid,
    name,
    price,
    analyticsRef: product.analyticsRef,
  };
  const productLink = useProductLink();
  const link = productLink(linkedProduct(product, shown.price), safeHref(product.clickUri), () =>
    analytics.productClick(shown, position)
  );
  const renderActions = useContext(ProductCardActionsContext);
  const actions = renderActions?.({
    productId: product.permanentid,
    name: name ?? product.permanentid,
    price,
    imageUrl: imageUrl ?? undefined,
    clickUri: product.clickUri,
    onCartChange: (change) => analytics.updateCart(shown, change),
  });

  return (
    <article className={styles.card} role="listitem" tabIndex={-1}>
      <div className={styles.imageWrapper}>
        {imageUrl ? (
          <img className={styles.image} src={imageUrl} alt={name ?? ''} />
        ) : (
          <div className={styles.imagePlaceholder} aria-label="No image available" />
        )}
        <div className={styles.badges}>
          <ProductBadges placements={product.badgePlacements} />
        </div>
      </div>
      <div className={styles.content}>
        {brand && <span className={styles.brand}>{brand}</span>}
        <h3 className={styles.name} title={name ?? ''}>
          {link ? (
            <a className={styles.link} {...link}>
              {name ?? product.permanentid}
            </a>
          ) : (
            name
          )}
        </h3>
        <ProductChildren product={product} onPromote={promote} />
        <div className={styles.pricing}>
          {price === undefined ? (
            <span className={styles.price}>&mdash;</span>
          ) : originalPrice === undefined ? (
            <span className={styles.price}>{formatPrice(price)}</span>
          ) : (
            <>
              <span className={styles.promoPrice}>{formatPrice(price)}</span>
              <span className={priceStyles.originalPrice}>{formatPrice(originalPrice)}</span>
            </>
          )}
        </div>
      </div>
      {actions != null && <div className={styles.actions}>{actions}</div>}
    </article>
  );
}

/**
 * A2-UI component for the `product-list`. The generic binder resolves `products` from
 * `ProductListPropsSchema`; a grid of product cards for decomposed commerce search surfaces.
 * Cards render `ProductCardActionsContext` actions. Opening a product sends `productClick`, and a
 * cart change from a card `updateCart`, each with the shown product's `analyticsRef`: a promoted
 * child's when the card shows one.
 * `products === undefined` (bindings not yet resolved) renders a loading state; an empty list
 * renders nothing.
 *
 * While a gesture is in flight, an optimistic control already shows the new choice (page 3) while
 * this grid still holds the previous results (page 2); the surface lock dims the grid meanwhile.
 */
export const ProductList = createComponentImplementation(
  {name: 'ProductList', schema: ProductListPropsSchema},
  // TODO(a2ui-react context): `context` is deprecated in @a2ui/react 0.16. Build this through
  // `view({node, buildChild})` (or a shared helper): props from `useNodeView`, and dispatch with
  // `useA2uiSurface()?.dispatchAction(action, node.componentId)`.
  ({props, context}) => {
    const products = props.products;

    if (products === undefined) {
      return (
        <div className={styles.loading} aria-label="Loading product list">
          Loading products…
        </div>
      );
    }

    if (products.length === 0) {
      return null;
    }

    return (
      <section>
        <div
          className={styles.grid}
          role="list"
          aria-label="Product list"
          {...resultsFocusTarget}
          {...productListTarget}
        >
          {products.map((product, index) => (
            <ProductCard
              key={product.permanentid}
              product={product}
              position={index + 1}
              context={context}
            />
          ))}
        </div>
      </section>
    );
  }
);
