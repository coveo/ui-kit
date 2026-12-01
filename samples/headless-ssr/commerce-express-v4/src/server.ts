/**
 * Express server for Coveo Headless Commerce SSR sample.
 *
 * Server-side SSR lifecycle (per request):
 * 1. Gathers the facts of the page: the navigator context (built from the request headers), the
 *    commerce context, the cart (restored from the external cart system), and the search
 *    parameters of the URL (query, facets, sort, pagination)
 * 2. Passes them to `fetchStaticState()`, which runs the search or listing request and returns the
 *    static state (the page facts included, so concurrent requests never share them)
 * 3. Renders the app HTML from the static state and embeds the static state for the browser
 * 4. Sends the fully rendered HTML to the client for fast, SEO-friendly delivery
 *
 * See client.ts for client-side hydration details.
 */
import {buildParameterSerializer, type SSRContextOptions} from '@coveo/headless/ssr-commerce-next';
import express, {type Request, type Response} from 'express';
import {renderApp} from './common/renderApp.js';
import {renderHtml} from './common/renderHtml.js';
import {parseCartItems} from './lib/cart.js';
import {listingEngineDefinition, searchEngineDefinition} from './lib/engine-definition.js';
import {LISTING_IDS} from './lib/listings.js';
import {getNavigatorContext} from './lib/navigatorContext.js';

const app = express();
const port = process.env.PORT || 3000;
app.use(express.static('dist'));

// `view.url` defaults to the page URL of the navigator context. The routes set it because the
// merchandising configuration of the sample organization targets the storefront URLs, not localhost.
const DEFAULT_CONTEXT: SSRContextOptions = {
  language: 'en',
  country: 'US',
  currency: 'USD',
};

const deserializeParameters = (req: Request) => {
  const {deserialize} = buildParameterSerializer();
  const url = new URL(req.url, `http://${req.headers.host ?? 'localhost'}`);
  return deserialize(url.searchParams);
};

// Restores the cart from the external cart system (a cookie in this sample; see
// `lib/externalCartApi.ts`) so it survives navigation and reloads.
//
// NOTE: This is a sample and is prone to XSS. The cookie is user-controlled
// (untrusted) input; it flows into the server-rendered HTML and the client-side
// cart re-render (see `components/Cart.ts`). A production app must treat this
// data as untrusted end-to-end and sanitize/encode it at every sink.
const getCartItems = (req: Request) => parseCartItems(req.headers.cookie);

// A hand-edited or truncated query string can fail to decode or to pass the
// validation of `fetchStaticState()` (for example `?page=-1`). When the request
// has one, it is sent back to the same page without it; otherwise the failure is
// a server error.
const handleFetchError = (req: Request, res: Response, error: unknown) => {
  console.error(`Error fetching the static state of ${req.originalUrl}:`, error);
  if (req.url.includes('?')) {
    res.redirect(req.path);
    return;
  }
  res.status(500).send('Internal Server Error');
};

app.get('/', (_req, res) => {
  res.redirect('/search');
});

app.get('/search', async (req, res) => {
  try {
    const staticState = await searchEngineDefinition.fetchStaticState({
      navigatorContext: getNavigatorContext(req),
      context: {...DEFAULT_CONTEXT, view: {url: 'https://sports.barca.group/search'}},
      cart: {items: getCartItems(req)},
      searchParams: deserializeParameters(req),
    });

    res.send(renderHtml(renderApp(staticState, '/search'), staticState));
  } catch (error) {
    handleFetchError(req, res, error);
  }
});

app.get('/listing/:listingId', async (req, res) => {
  const {listingId} = req.params;
  if (!LISTING_IDS.has(listingId)) {
    res.status(404).send('Listing not found');
    return;
  }

  try {
    const staticState = await listingEngineDefinition.fetchStaticState({
      navigatorContext: getNavigatorContext(req),
      context: {
        ...DEFAULT_CONTEXT,
        view: {url: `https://sports.barca.group/browse/promotions/${listingId}`},
      },
      cart: {items: getCartItems(req)},
      searchParams: deserializeParameters(req),
    });

    res.send(renderHtml(renderApp(staticState, `/listing/${listingId}`), staticState));
  } catch (error) {
    handleFetchError(req, res, error);
  }
});

app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});
