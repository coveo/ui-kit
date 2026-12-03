import {createComponentImplementation} from '@a2ui/react';
import {ProductListPropsSchema} from '@coveo/thermidor-schema/zod3';
import {renderChildList} from '../child-list.js';
import {ProductCardPositionContext} from '../ProductCard/ProductCardRow.js';
import {productListTarget, resultsFocusTarget} from '../results-focus.js';
import styles from './ProductList.module.css';

/**
 * A2-UI component for the `product-list`. The generic binder resolves `products` from
 * `ProductListPropsSchema`; a grid of product cards for decomposed commerce search surfaces. Each
 * card is a `ProductCard` row drawn from the `productRows` template the producer wrote, which
 * records its own clicks and cart changes; the list tells each card its position.
 * `products === undefined` (bindings not yet resolved) renders a loading state; an empty list
 * renders nothing.
 *
 * While a gesture is in flight, an optimistic control already shows the new choice (page 3) while
 * this grid still holds the previous results (page 2); the surface lock dims the grid meanwhile.
 */
export const ProductList = createComponentImplementation(
  {name: 'ProductList', schema: ProductListPropsSchema},
  ({props, buildChild}) => {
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
          {renderChildList(props.productRows, buildChild, (card, position) => (
            <ProductCardPositionContext.Provider value={position}>
              {card}
            </ProductCardPositionContext.Provider>
          ))}
        </div>
      </section>
    );
  }
);
