import {useState, useRef, useEffect, useCallback} from 'react';

import {createComponentImplementation} from '@a2ui/react';
import type {Product} from '@coveo/converse-schema';
import {ProductCarouselPropsSchema} from '@coveo/converse-schema/zod3';
import {resolveDisplayedPrice} from '../../context/displayed-price.js';
import {useAnalyticsActions, type AnalyticsProduct} from '../analytics-actions.js';
import {A2UIProductCard} from '../ProductCard/ProductCard.js';
import {linkedProduct} from '../product-link.js';
import styles from './ProductCarousel.module.css';

/**
 * A2-UI component for the `product-carousel`. The generic binder resolves `products` / `heading`
 * from `ProductCarouselPropsSchema`; a horizontally scrollable track of product cards, with
 * scroll-affordance nav buttons driven by local scroll state. The app may add actions to each card
 * through `ProductCardActionsContext`. Opening a product sends `productClick`, and a cart change
 * from a card `updateCart`, each with the product's `analyticsRef`.
 */
export const ProductCarousel = createComponentImplementation(
  {
    name: 'ProductCarousel',
    schema: ProductCarouselPropsSchema,
  },
  // TODO(a2ui-react context): `context` is deprecated in @a2ui/react 0.16. Build this through
  // `view({node, buildChild})` (or a shared helper): props from `useNodeView`, and dispatch with
  // `useA2uiSurface()?.dispatchAction(action, node.componentId)`.
  ({props, context}) => {
    const products = props.products ?? [];
    const analytics = useAnalyticsActions(context);
    const heading = props.heading ?? '';
    const trackRef = useRef<HTMLDivElement>(null);
    const [canScrollLeft, setCanScrollLeft] = useState(false);
    const [canScrollRight, setCanScrollRight] = useState(false);

    const updateScrollState = useCallback(() => {
      const track = trackRef.current;
      if (!track) return;
      setCanScrollLeft(track.scrollLeft > 0);
      setCanScrollRight(track.scrollLeft + track.clientWidth < track.scrollWidth - 1);
    }, []);

    useEffect(() => {
      const track = trackRef.current;
      if (!track) return;
      updateScrollState();
      track.addEventListener('scroll', updateScrollState);
      const observer = new ResizeObserver(updateScrollState);
      observer.observe(track);
      return () => {
        track.removeEventListener('scroll', updateScrollState);
        observer.disconnect();
      };
    }, [updateScrollState, products.length]);

    if (products.length === 0) {
      return null;
    }

    const scrollBy = (direction: 'left' | 'right') => {
      const track = trackRef.current;
      if (!track) return;
      const scrollAmount = track.clientWidth * 0.8;
      track.scrollBy({
        left: direction === 'right' ? scrollAmount : -scrollAmount,
        behavior: 'smooth',
      });
    };

    return (
      <section className={styles.container}>
        {heading && <h3 className={styles.heading}>{heading}</h3>}
        <div className={styles.trackWrapper}>
          {canScrollLeft && (
            <button
              className={`${styles.navButton} ${styles.navLeft}`}
              onClick={() => scrollBy('left')}
              aria-label="Scroll left"
            >
              ‹
            </button>
          )}
          <div
            className={styles.track}
            ref={trackRef}
            tabIndex={0}
            role="region"
            aria-label={heading || 'Products'}
          >
            {products.map((product: Product, index: number) => {
              const {price, originalPrice} = resolveDisplayedPrice(product);
              const shown: AnalyticsProduct = {
                productId: product.permanentid,
                name: product.ec_name,
                price,
                analyticsRef: product.analyticsRef,
              };
              return (
                <div className={styles.cardSlot} key={product.permanentid}>
                  <A2UIProductCard
                    ec_name={product.ec_name}
                    ec_brand={product.ec_brand}
                    ec_price={price}
                    originalPrice={originalPrice}
                    ec_image={product.ec_images?.[0]}
                    ec_product_id={product.permanentid}
                    linked={linkedProduct(product, shown.price)}
                    clickUri={product.clickUri}
                    onOpen={() => analytics.productClick(shown, index + 1)}
                    onCartChange={(change) => analytics.updateCart(shown, change)}
                  />
                </div>
              );
            })}
          </div>
          {canScrollRight && (
            <button
              className={`${styles.navButton} ${styles.navRight}`}
              onClick={() => scrollBy('right')}
              aria-label="Scroll right"
            >
              ›
            </button>
          )}
        </div>
      </section>
    );
  }
);
