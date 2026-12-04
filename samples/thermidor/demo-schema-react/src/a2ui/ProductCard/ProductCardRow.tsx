import {createContext, useContext, useMemo} from 'react';
import {createComponentImplementation} from '@a2ui/react';
import type {Product} from '@coveo/thermidor-schema';
import {ProductCardPropsSchema} from '@coveo/thermidor-schema/zod3';
import {ProductBadges} from '../ProductBadges/ProductBadges.js';
import {ProductChildren} from '../ProductChildren/ProductChildren.js';
import {usePromotedProduct} from '../ProductChildren/use-promoted-product.js';
import {formatConfiguredPrice as formatPrice} from '../../context/format-configured-price.js';
import {ProductCardActionsContext} from './product-card-actions.js';
import styles from '../ProductList/ProductList.module.css';

/** The position of the card drawn below in its list, from 0. */
export const ProductCardPositionContext = createContext(0);

/**
 * A2-UI component for one product of a product list, drawn from the list's `productRows`
 * template: every prop is bound to the row's item, and `productClick` and `updateCart` are Actions
 * the producer wrote, reading the product's id and name from the item. The card writes what only it
 * knows first, through the input bindings' setters: the price it shows, its position, and the cart
 * change.
 */
export const ProductCard = createComponentImplementation(
  {name: 'ProductCard', schema: ProductCardPropsSchema},
  ({props}) => {
    const position = useContext(ProductCardPositionContext);
    const renderActions = useContext(ProductCardActionsContext);
    const {productId, name, brand, listPrice, promoPrice, images, clickUri} = props;
    const {badgePlacements, children, totalNumberOfChildren} = props;
    // One object per product, so a promoted variant survives a write that changes nothing.
    const listed = useMemo(
      () =>
        ({
          permanentid: productId,
          ec_name: name,
          ec_brand: brand,
          ec_price: listPrice,
          ec_promo_price: promoPrice,
          ec_images: images,
          clickUri,
          badgePlacements,
          children,
          totalNumberOfChildren,
          additionalFields: {},
        }) as Product,
      [
        productId,
        name,
        brand,
        listPrice,
        promoPrice,
        images,
        clickUri,
        badgePlacements,
        children,
        totalNumberOfChildren,
      ]
    );
    const [product, promote] = usePromotedProduct(listed);
    if (productId === undefined) {
      return null;
    }

    const imageUrl = product.ec_images?.[0] ?? null;
    const {ec_price: shownPrice, ec_promo_price: shownPromo} = product;
    const hasPromo =
      shownPromo !== undefined && shownPrice !== undefined && shownPromo < shownPrice;
    const effectivePrice = hasPromo ? shownPromo : shownPrice;

    // The contract allows an unknown price (null), which the binder's setter types leave out.
    const shownPriceInput = (effectivePrice ?? null) as number;
    const recordClick = () => {
      props.setInputPrice(shownPriceInput);
      props.setInputPosition(position);
      void props.productClick?.();
    };
    const recordCartChange = (operation: 'add' | 'remove', quantity: number) => {
      props.setInputPrice(shownPriceInput);
      props.setInputQuantity(quantity);
      props.setInputOperation(operation);
      void props.updateCart?.();
    };
    const actions = renderActions?.({
      productId: product.permanentid,
      name: product.ec_name ?? product.permanentid,
      price: effectivePrice,
      imageUrl: imageUrl ?? undefined,
      clickUri: product.clickUri,
      onCartChange: recordCartChange,
    });

    return (
      <article className={styles.card} role="listitem" tabIndex={-1}>
        <div className={styles.imageWrapper}>
          {imageUrl ? (
            <img className={styles.image} src={imageUrl} alt={product.ec_name ?? ''} />
          ) : (
            <div className={styles.imagePlaceholder} aria-label="No image available" />
          )}
          <div className={styles.badges}>
            <ProductBadges placements={product.badgePlacements} />
          </div>
        </div>
        <div className={styles.content}>
          {product.ec_brand && <span className={styles.brand}>{product.ec_brand}</span>}
          <h3 className={styles.name} title={product.ec_name ?? ''}>
            {product.clickUri ? (
              <a
                className={styles.link}
                href={product.clickUri}
                target="_blank"
                rel="noopener noreferrer"
                onClick={recordClick}
              >
                {product.ec_name}
              </a>
            ) : (
              product.ec_name
            )}
          </h3>
          <ProductChildren product={product} onPromote={promote} />
          <div className={styles.pricing}>
            {shownPrice === undefined ? (
              <span className={styles.price}>&mdash;</span>
            ) : hasPromo ? (
              <>
                <span className={styles.promoPrice}>{formatPrice(shownPromo!)}</span>
                <span className={styles.originalPrice}>{formatPrice(shownPrice)}</span>
              </>
            ) : (
              <span className={styles.price}>{formatPrice(shownPrice)}</span>
            )}
          </div>
        </div>
        {actions != null && <div className={styles.actions}>{actions}</div>}
      </article>
    );
  }
);
