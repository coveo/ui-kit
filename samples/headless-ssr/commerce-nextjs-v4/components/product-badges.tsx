'use client';

import {useEffect} from 'react';
import {useProductEnrichment} from '@/lib/commerce-engine';

export default function ProductBadges() {
  const {state, methods} = useProductEnrichment();

  useEffect(() => {
    if (methods === undefined) return;
    methods.getBadges();
  }, [methods]);

  const allBadges = state.products.flatMap((product) =>
    product.badgePlacements.flatMap((placement) =>
      placement.badges.map((badge, index) => ({
        key: `${product.productId}-${placement.placementId}-${index}`,
        badge,
      }))
    )
  );

  if (allBadges.length === 0) {
    return null;
  }

  return (
    <ul className="ProductBadges">
      {allBadges.map(({key, badge}) => (
        <li
          key={key}
          className="ProductBadge"
          style={{backgroundColor: badge.backgroundColor, color: badge.textColor}}
        >
          {badge.iconUrl && <img src={badge.iconUrl} alt="" width={20} height={20} />}
          <span>{badge.text}</span>
        </li>
      ))}
    </ul>
  );
}
