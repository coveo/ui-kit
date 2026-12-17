import {useContext} from 'react';
import {createComponentImplementation} from '@a2ui/react';
import type {ComparisonAttribute, ComparisonProduct} from '@coveo/converse-schema';
import {ComparisonTablePropsSchema} from '@coveo/converse-schema/zod3';
import {useAnalyticsActions} from '../analytics-actions.js';
import {ProductCardActionsContext} from '../ProductCard/product-card-actions.js';
import {
  DEFAULT_MAX_LINKS,
  RelatedDocumentList,
  toLinkLimit,
  visibleDocuments,
} from '../RelatedDocuments/RelatedDocumentList.js';
import {formatConfiguredPrice as formatPrice} from '../../context/format-configured-price.js';
import styles from './ComparisonTable.module.css';

export interface ComparisonTableOptions {
  /**
   * Most related documents each Additional information cell lists, in the order the agent sent
   * them. Fractions round down; `0`, a negative number or `NaN` hides the row, and `Infinity` lists
   * every document.
   */
  maxLinks?: number;
}

const comparisonTableApi = {name: 'ComparisonTable', schema: ComparisonTablePropsSchema};
type ComparisonTableRender = Parameters<
  typeof createComponentImplementation<typeof comparisonTableApi>
>[1];

function ComparisonProductHeader({product}: {product: ComparisonProduct}) {
  const renderActions = useContext(ProductCardActionsContext);
  const actions = renderActions?.({
    productId: product.productId,
    name: product.name,
    price: product.price,
    imageUrl: product.imageUrl,
  });

  return (
    <div className={styles.productCell} role="columnheader">
      {product.imageUrl && (
        <img
          className={styles.productImage}
          src={product.imageUrl}
          alt={product.name}
          loading="lazy"
        />
      )}
      <span className={styles.productName}>{product.name}</span>
      {actions != null && <div className={styles.productActions}>{actions}</div>}
    </div>
  );
}

/**
 * A2-UI component for the `comparison-table`. The generic binder resolves the heading, AI summary,
 * compared products, and attribute descriptors directly from `ComparisonTablePropsSchema` (bound to
 * the A2-UI data model) and renders the aligned comparison grid: a header row with each product's
 * image and name, a price row, one row per attribute (excluding `brand`), and an Additional
 * information row with each product's related documents, omitted when none has any. Each header
 * cell renders the `ProductCardActionsContext` actions for its product. Opening a related document
 * sends `documentClick` with the document's `analyticsRef`; the table declares no product action, so
 * its products send none. The framing, products, and attributes are owned by the backend and
 * delivered through the component's `{"@path"}` bindings.
 */
const renderComparisonTable =
  (linkLimit: number): ComparisonTableRender =>
  // TODO(a2ui-react context): `context` is deprecated in @a2ui/react 0.16. Build this through
  // `view({node, buildChild})` (or a shared helper): props from `useNodeView`, and dispatch with
  // `useA2uiSurface()?.dispatchAction(action, node.componentId)`.
  ({props, context}) => {
    const analytics = useAnalyticsActions(context);
    const heading = props.heading ?? '';
    const summary = props.summary ?? '';
    const products = props.products ?? [];
    const attributes = props.attributes ?? [];

    if (products.length === 0) {
      return null;
    }

    const documentsByProduct = products.map((product: ComparisonProduct) =>
      visibleDocuments(product.relatedDocuments, linkLimit)
    );

    // Left label column plus one 1fr column per compared product, so the grid stays
    // aligned for any number of columns.
    const gridTemplateColumns = `100px repeat(${products.length}, 1fr)`;

    return (
      <>
        <section className={styles.container}>
          <h3 className={styles.heading}>{heading}</h3>
          <div className={styles.tableWrapper}>
            <div className={styles.table} role="table" aria-label={heading}>
              <div className={styles.row} role="row" style={{gridTemplateColumns}}>
                <div className={styles.labelCell} role="columnheader">
                  Product
                </div>
                {products.map((product: ComparisonProduct) => (
                  <ComparisonProductHeader key={product.productId} product={product} />
                ))}
              </div>
              <div className={styles.row} role="row" style={{gridTemplateColumns}}>
                <div className={styles.labelCell} role="rowheader">
                  Price
                </div>
                {products.map((product: ComparisonProduct) => (
                  <div key={`price-${product.productId}`} className={styles.valueCell} role="cell">
                    <span className={styles.priceValue}>
                      {product.price !== undefined ? formatPrice(product.price) : '—'}
                    </span>
                  </div>
                ))}
              </div>
              {attributes
                .filter((attr: ComparisonAttribute) => attr.key !== 'brand')
                .map((attr: ComparisonAttribute) => (
                  <div
                    key={attr.key}
                    className={styles.row}
                    role="row"
                    style={{gridTemplateColumns}}
                  >
                    <div className={styles.labelCell} role="rowheader">
                      {attr.label}
                    </div>
                    {products.map((product: ComparisonProduct) => (
                      <div
                        key={`${attr.key}-${product.productId}`}
                        className={styles.valueCell}
                        role="cell"
                      >
                        {product.values?.[attr.key] ?? '—'}
                      </div>
                    ))}
                  </div>
                ))}
              {documentsByProduct.some((documents) => documents.length > 0) && (
                <div className={styles.row} role="row" style={{gridTemplateColumns}}>
                  <div className={styles.labelCell} role="rowheader">
                    Additional information
                  </div>
                  {products.map((product: ComparisonProduct, index: number) => (
                    <div
                      key={`documents-${product.productId}`}
                      className={`${styles.valueCell} ${styles.documentsCell}`}
                      role="cell"
                    >
                      {documentsByProduct[index].length > 0 ? (
                        <RelatedDocumentList
                          documents={documentsByProduct[index]}
                          compact
                          onOpen={analytics.documentClick}
                        />
                      ) : (
                        '—'
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
        <div className={styles.summaryContainer}>
          <div className={styles.summaryHeader}>
            <span className={styles.summaryIcon} aria-hidden="true">
              ✦
            </span>
            <span className={styles.summaryLabel}>AI Summary</span>
          </div>
          <div className={styles.summaryText}>{summary}</div>
        </div>
      </>
    );
  };

export function createComparisonTable({maxLinks = DEFAULT_MAX_LINKS}: ComparisonTableOptions = {}) {
  return createComponentImplementation(
    comparisonTableApi,
    renderComparisonTable(toLinkLimit(maxLinks))
  );
}
