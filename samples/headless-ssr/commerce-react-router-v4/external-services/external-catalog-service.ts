/**
 * This module is meant to simulate an API that interacts with a catalog managed through an external system.
 *
 * For the sake of simplicity, the product pages carry the name and the price of the product in their
 * URL (`/products/<id>?name=<name>&price=<price>`), and this simulated API reads them from there. In a
 * real storefront, it calls the system that manages the catalog.
 */

export type ExternalCatalogItem = {
  uniqueId: string;
  productName: string;
  pricePerUnit: number;
};

async function getItem(uniqueId: string, url: URL): Promise<ExternalCatalogItem> {
  return {
    uniqueId,
    productName: url.searchParams.get('name') ?? uniqueId,
    pricePerUnit: Number.parseFloat(url.searchParams.get('price') ?? '0'),
  };
}

const externalCatalogService = {getItem};
export default externalCatalogService;
