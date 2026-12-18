import {useContext} from 'react';
import {formatConfiguredPrice as formatPrice} from '../../context/format-configured-price.js';
import type {CartChange} from '../analytics-actions.js';
import {useProductLink, type LinkedProduct} from '../product-link.js';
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
  /** The product as its page shows it; by default, what the card shows of it. */
  linked?: LinkedProduct;
  clickUri?: string;
  /** Called when the shopper opens the product's link, before it navigates. */
  onOpen?: () => void;
  /** Called with each change the shopper makes to the cart from the card. */
  onCartChange?: (change: CartChange) => void;
}

export function A2UIProductCard(props: A2UIProductCardProps) {
  const {
    ec_name,
    ec_brand,
    ec_price,
    originalPrice,
    ec_image,
    ec_product_id,
    linked,
    clickUri,
    onOpen,
    onCartChange,
  } = props;
  const renderActions = useContext(ProductCardActionsContext);
  const productLink = useProductLink();
  const link = productLink(
    ec_product_id === undefined
      ? undefined
      : (linked ?? {
          productId: ec_product_id,
          name: ec_name,
          brand: ec_brand,
          price: ec_price,
          originalPrice,
          imageUrl: ec_image,
          clickUri,
        }),
    clickUri,
    onOpen
  );
  const actions =
    renderActions && ec_product_id
      ? renderActions({
          productId: ec_product_id,
          name: ec_name ?? ec_product_id,
          price: ec_price,
          imageUrl: ec_image,
          clickUri,
          onCartChange,
        })
      : null;

  return (
    <div className={styles.card}>
      {ec_image && (
        <img className={styles.image} src={ec_image} alt={ec_name ?? 'Product'} loading="lazy" />
      )}
      <div className={styles.content}>
        {link ? (
          <a className={styles.name} {...link}>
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
