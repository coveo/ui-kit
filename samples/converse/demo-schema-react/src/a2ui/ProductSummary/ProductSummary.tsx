import {useContext} from 'react';
import {createComponentImplementation} from '@a2ui/react';
import type {Product} from '@coveo/converse-schema';
import {ProductSummaryPropsSchema} from '@coveo/converse-schema/zod3';
import {useAnalyticsActions, type AnalyticsProduct} from '../analytics-actions.js';
import {linkedProduct, useProductLink} from '../product-link.js';
import {ProductCardActionsContext} from '../ProductCard/product-card-actions.js';
import {safeHref} from '../safe-href.js';
import {formatConfiguredPrice as formatPrice} from '../../context/format-configured-price.js';
import styles from './ProductSummary.module.css';

function resolveProductImage(product: Product): string | null {
  const images = product.ec_images;
  if (Array.isArray(images) && images.length > 0) {
    return images[0];
  }
  return null;
}

function resolvePrice(product: Product): number | undefined {
  const {ec_price: price, ec_promo_price: promoPrice} = product;
  if (promoPrice === undefined) {
    return price;
  }
  return price === undefined || promoPrice < price ? promoPrice : price;
}

/**
 * A2-UI component for the `product-summary`: a compact single-product summary row for a bundle
 * category slot. The generic binder resolves `categoryLabel` / `product` from
 * `ProductSummaryPropsSchema`. The row renders the `ProductCardActionsContext` actions for its
 * product. Opening the product sends `productClick`, and a cart change from the row `updateCart`,
 * each with the product's `analyticsRef`. `categoryLabel === undefined` (bindings not yet resolved)
 * renders a loading state.
 */
export const ProductSummary = createComponentImplementation(
  {
    name: 'ProductSummary',
    schema: ProductSummaryPropsSchema,
  },
  // TODO(a2ui-react context): `context` is deprecated in @a2ui/react 0.16. Build this through
  // `view({node, buildChild})` (or a shared helper): props from `useNodeView`, and dispatch with
  // `useA2uiSurface()?.dispatchAction(action, node.componentId)`.
  ({props, context}) => {
    const renderActions = useContext(ProductCardActionsContext);
    const analytics = useAnalyticsActions(context);
    const productLink = useProductLink();

    if (props.categoryLabel === undefined) {
      return (
        <div className={styles.loading} aria-label="Loading product summary">
          Loading…
        </div>
      );
    }

    const {categoryLabel, product} = props;
    const name = product?.ec_name ?? categoryLabel;
    const imageUrl = product ? resolveProductImage(product) : null;
    const price = product ? resolvePrice(product) : undefined;
    const shown: AnalyticsProduct | undefined = product
      ? {
          productId: product.permanentid,
          name: product.ec_name,
          price,
          analyticsRef: product.analyticsRef,
        }
      : undefined;
    const link =
      product &&
      shown &&
      productLink(linkedProduct(product, price), safeHref(product.clickUri), () =>
        analytics.productClick(shown, 1)
      );
    const actions =
      product &&
      shown &&
      renderActions?.({
        productId: product.permanentid,
        name: product.ec_name ?? product.permanentid,
        price,
        imageUrl: imageUrl ?? undefined,
        clickUri: product.clickUri,
        onCartChange: (change) => analytics.updateCart(shown, change),
      });

    return (
      <div className={styles.itemRow} role="listitem">
        {imageUrl ? (
          <img className={styles.itemImage} src={imageUrl} alt={name ?? ''} />
        ) : (
          <div className={styles.itemImage} aria-label="No image available" />
        )}
        <div className={styles.itemInfo}>
          {link ? (
            <a className={`${styles.itemName} ${styles.itemLink}`} title={name ?? ''} {...link}>
              {name}
            </a>
          ) : (
            <span className={styles.itemName} title={name ?? ''}>
              {name}
            </span>
          )}
          {product?.ec_shortdesc && (
            <span className={styles.itemDescription} title={product.ec_shortdesc}>
              {product.ec_shortdesc}
            </span>
          )}
          {price !== undefined && <span className={styles.itemPrice}>{formatPrice(price)}</span>}
        </div>
        {actions != null && <div className={styles.itemActions}>{actions}</div>}
      </div>
    );
  }
);
