import type {ContextOptions} from '@coveo/headless-react/ssr-commerce-next';
import * as externalCartAPI from '@/actions/external-cart-api';
import ProductBadges from '@/components/product-badges';
import ProductDetail from '@/components/product-detail';
import ProductViewer from '@/components/product-viewer';
import {StandaloneProvider} from '@/components/providers/providers';
import ViewedTogether from '@/components/recommendations/viewed-together';
import StandaloneSearchBox from '@/components/standalone-search-box';
import {standaloneEngineDefinition} from '@/lib/commerce-engine';
import {getNavigatorContext} from '@/lib/navigator-context';
import {defaultContext} from '@/utils/context';
import {readProductSummary} from '@/utils/product-url';

export default async function ProductPage({
  params,
  searchParams,
}: {
  params: Promise<{productId: string}>;
  searchParams: Promise<{[key: string]: string | string[] | undefined}>;
}) {
  const {productId} = await params;
  const product = readProductSummary(await searchParams, productId);

  const navigatorContext = await getNavigatorContext();

  // Fetch the cart items from the external service.
  const items = await externalCartAPI.getCart();

  // `view.url` defaults to the page URL of the navigator context; this sample sets it because the
  // merchandising rules of the sample organization target the storefront URL, not localhost.
  const context: ContextOptions = {
    language: defaultContext.language,
    country: defaultContext.country,
    currency: defaultContext.currency,
    view: {
      url: `https://sports.barca.group/products/${productId}`,
    },
  };

  // The product ID seeds the "viewed together" slot and the badges with the product being viewed.
  const staticState = await standaloneEngineDefinition.fetchStaticState({
    navigatorContext,
    context,
    cart: {items},
    recommendations: ['viewedTogether'],
    productId,
  });

  return (
    <StandaloneProvider staticState={staticState}>
      <ProductViewer productId={productId} name={product.name} price={product.price} />
      <StandaloneSearchBox />
      <ProductDetail productId={productId} {...product}>
        <ProductBadges />
      </ProductDetail>
      <section className="Recommendations">
        <ViewedTogether />
      </section>
    </StandaloneProvider>
  );
}

export const dynamic = 'force-dynamic';
