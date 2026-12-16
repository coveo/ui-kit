import {useContext} from 'react';
import type {Product} from '@coveo/converse-schema';
import {resolveDisplayedPrice} from '../../context/displayed-price.js';
import {formatConfiguredPrice as formatPrice} from '../../context/format-configured-price.js';
import {ProductCardActionsContext} from './product-card-actions.js';
import priceStyles from '../product-price.module.css';
import styles from './ProductCard.module.css';

interface A2UIProductCardProps {
  ec_name?: string;
  ec_brand?: string;
  ec_price?: number;
  /** The regular price, struck through next to a lower `ec_price`. */
  originalPrice?: number;
  ec_image?: string;
  ec_product_id?: string;
  clickUri?: string;
}

/** The price props of an {@link A2UIProductCard} for `product`. */
export function displayedPriceProps(
  product: Pick<Product, 'ec_price' | 'ec_promo_price'>
): Pick<A2UIProductCardProps, 'ec_price' | 'originalPrice'> {
  const {price, originalPrice} = resolveDisplayedPrice(product);
  return {ec_price: price, originalPrice};
}

export function A2UIProductCard(props: A2UIProductCardProps) {
  const {ec_name, ec_brand, ec_price, originalPrice, ec_image, ec_product_id, clickUri} = props;
  const renderActions = useContext(ProductCardActionsContext);
  const actions =
    renderActions && ec_product_id
      ? renderActions({
          productId: ec_product_id,
          name: ec_name ?? ec_product_id,
          price: ec_price,
          imageUrl: ec_image,
          clickUri,
        })
      : null;

  return (
    <div className={styles.card}>
      {ec_image && (
        <img className={styles.image} src={ec_image} alt={ec_name ?? 'Product'} loading="lazy" />
      )}
      <div className={styles.content}>
        {clickUri ? (
          <a className={styles.name} href={clickUri} target="_blank" rel="noopener noreferrer">
            {ec_name}
          </a>
        ) : (
          <span className={styles.name}>{ec_name}</span>
        )}
        {ec_brand && <span className={styles.brand}>{ec_brand}</span>}
        {ec_price !== undefined && (
          <div className={styles.pricing}>
            <span className={styles.price}>{formatPrice(ec_price)}</span>
            {originalPrice !== undefined && (
              <span className={priceStyles.originalPrice}>{formatPrice(originalPrice)}</span>
            )}
          </div>
        )}
        {actions != null && <div className={styles.actions}>{actions}</div>}
      </div>
    </div>
  );
}
