'use client';

import type {Product} from '@coveo/headless-react/ssr-commerce-next';
import {effectivePrice} from '@/utils/effective-price';
import {formatCurrency} from '@/utils/format-currency';

interface ProductPriceProps {
  product: Product;
  language: string;
  currency: string;
}

/**
 * Renders a product's price. When a promotional price lower than the base
 * price is available, the adjusted (promotional) price is shown alongside the
 * original base price, struck through.
 */
export default function ProductPrice({product, language, currency}: ProductPriceProps) {
  const basePrice = product.ec_price;
  const price = effectivePrice(product);

  if (price == null) {
    return <span className="ProductPrice ProductPriceUnavailable">Price not available</span>;
  }

  if (basePrice != null && price < basePrice) {
    return (
      <span className="ProductPrice ProductPrice--discounted">
        <span className="ProductPricePromo">{formatCurrency(price, language, currency)}</span>
        <s className="ProductPriceOriginal">{formatCurrency(basePrice, language, currency)}</s>
      </span>
    );
  }

  return <span className="ProductPrice">{formatCurrency(price, language, currency)}</span>;
}
