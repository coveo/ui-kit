'use client';

import Image from 'next/image';
import type {ReactNode} from 'react';
import {useCommerceContext} from '@/lib/commerce-engine';
import {formatCurrency} from '@/utils/format-currency';
import type {ProductSummary} from '@/utils/product-url';

interface ProductDetailProps extends ProductSummary {
  productId: string;
  children?: ReactNode;
}

export default function ProductDetail({
  productId,
  name,
  price,
  image,
  children,
}: ProductDetailProps) {
  const {state: contextState} = useCommerceContext();

  return (
    <article className="ProductDetail">
      {image ? (
        <Image className="ProductDetailImage" src={image} alt={name} width={420} height={420} />
      ) : (
        <span className="ProductDetailImage ProductImagePlaceholder" aria-hidden="true" />
      )}
      <div className="ProductDetailInfo">
        <h2 className="ProductDetailName">{name}</h2>
        {Number.isFinite(price) && (
          <span className="ProductPrice">
            {formatCurrency(price, contextState.language, contextState.currency)}
          </span>
        )}
        <p className="ProductDetailId">Product ID: {productId}</p>
        {children}
      </div>
    </article>
  );
}
