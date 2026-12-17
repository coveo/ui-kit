import type {LinkedProduct} from '../../a2ui/product-link.js';

const KEY = 'demo-opened-products';
const MAX_PRODUCTS = 50;

export interface ProductSnapshots {
  /**
   * Keeps the product as the newest one, over what was kept for its id: a field it sets, even to
   * `undefined`, replaces the kept one, and a field it leaves out keeps it.
   */
  keep(product: LinkedProduct): void;
  find(productId: string): LinkedProduct | undefined;
}

interface ProductSnapshotsOptions {
  /** Prefixes the key, so configurations served from the same origin keep their products apart. */
  scope?: string;
  /** `localStorage` by default. */
  storage?: () => Storage;
  max?: number;
}

/**
 * The products the shopper opened, newest first, as their links showed them: the sample has no
 * catalog to read a product page from. They are kept in `localStorage`, at most 50, so a product
 * page reloaded or opened in a new tab still shows its product. When storage is unavailable or
 * full, the products opened in this page are kept in memory, and read from there until storage
 * takes them again.
 */
export function createProductSnapshots({
  scope,
  storage = () => window.localStorage,
  max = MAX_PRODUCTS,
}: ProductSnapshotsOptions = {}): ProductSnapshots {
  const key = scope ? `${scope}:${KEY}` : KEY;
  let inMemory: LinkedProduct[] = [];
  // Whether the products in memory are newer than storage's, since a write failed.
  let unsaved = false;

  function read(): LinkedProduct[] {
    if (unsaved) {
      return inMemory;
    }
    try {
      const raw = storage().getItem(key);
      const products: unknown = raw ? JSON.parse(raw) : [];
      if (Array.isArray(products)) {
        return products.filter(isLinkedProduct);
      }
    } catch {
      // Unavailable or unreadable storage: the products kept in memory.
    }
    return inMemory;
  }

  function find(productId: string) {
    const matches = (product: LinkedProduct) => product.productId === productId;
    return read().find(matches) ?? inMemory.find(matches);
  }

  return {
    keep(product) {
      const products = [
        {...find(product.productId), ...product},
        ...read().filter(({productId}) => productId !== product.productId),
      ].slice(0, max);
      inMemory = products;
      try {
        storage().setItem(key, JSON.stringify(products));
        unsaved = false;
      } catch {
        unsaved = true;
      }
    },
    find,
  };
}

function isLinkedProduct(value: unknown): value is LinkedProduct {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as {productId?: unknown}).productId === 'string'
  );
}
