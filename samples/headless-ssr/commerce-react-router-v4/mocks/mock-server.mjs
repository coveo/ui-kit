import {
  commerceFacetTransformer,
  MockCommerceApi,
  recommendationResponses,
} from '@coveo/platform-mock-api/commerce';
import {createMiddleware} from '@mswjs/http-middleware';
import express from 'express';

const port = Number.parseInt(process.env.MOCK_API_PORT ?? '9090', 10);
const baseUrl = `http://localhost:${port}`;

const api = new MockCommerceApi(baseUrl);
// Like the Commerce API, answer with the facet values that the request selects.
api.searchEndpoint.addRequestTransformer(commerceFacetTransformer);
api.productListingEndpoint.addRequestTransformer(commerceFacetTransformer);
// The default recommendations have no product IDs; these are products of the sample catalog.
api.recommendationEndpoint.mock(() => recommendationResponses.richResponse);

const app = express();

// The app and this server run on different ports, so client-side calls are
// cross-origin. Without these headers the browser rejects every response and the
// engine silently falls back to whatever state the server already rendered.
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  // The `*` wildcard does not cover the `Authorization` header, so echo the requested headers.
  res.setHeader(
    'Access-Control-Allow-Headers',
    req.headers['access-control-request-headers'] ?? 'Authorization, Content-Type'
  );
  next();
});
app.options('*splat', (_req, res) => res.sendStatus(204));

// Playwright polls this route to know when the server is ready.
app.get('/health', (_req, res) => res.status(200).send('ok'));
// The standalone search box asks where to send a query when it is submitted. `null` means that no
// query pipeline redirection trigger applies, so the search box goes to its own search page.
app.post('/rest/organizations/:orgId/commerce/v2/search/redirect', (_req, res) =>
  res.json({redirect: null})
);
app.use(createMiddleware(...api.handlers));

app.listen(port, () => console.log(`Mock API server running at ${baseUrl}`));
