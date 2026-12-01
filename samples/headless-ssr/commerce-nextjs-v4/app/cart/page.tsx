import type {ContextOptions} from '@coveo/headless-react/ssr-commerce-next';
import * as externalCartAPI from '@/actions/external-cart-api';
import Cart from '@/components/cart';
import {StandaloneProvider} from '@/components/providers/providers';
import PopularBought from '@/components/recommendations/popular-bought';
import StandaloneSearchBox from '@/components/standalone-search-box';
import {standaloneEngineDefinition} from '@/lib/commerce-engine';
import {getNavigatorContext} from '@/lib/navigator-context';
import {defaultContext} from '@/utils/context';

export default async function CartPage() {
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
      url: 'https://sports.barca.group/cart',
    },
  };

  // One call builds the static state of the page and requests its recommendation slot.
  const staticState = await standaloneEngineDefinition.fetchStaticState({
    navigatorContext,
    context,
    cart: {items},
    recommendations: ['popularBought'],
  });

  return (
    <StandaloneProvider staticState={staticState}>
      <StandaloneSearchBox />
      <h2>Cart</h2>
      <Cart />
      <section className="Recommendations">
        <PopularBought />
      </section>
    </StandaloneProvider>
  );
}

export const dynamic = 'force-dynamic';
