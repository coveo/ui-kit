import {
  MockSearchApi,
  searchFacetSearchTransformer,
  searchFacetTransformer,
} from '@coveo/platform-mock-api/search';
import {createMiddleware} from '@mswjs/http-middleware';
import express from 'express';

const port = Number.parseInt(process.env.MOCK_API_PORT ?? '9090', 10);
const baseUrl = `http://localhost:${port}`;

/**
 * The base response holds the same 120 results whatever the request. The Search API answers with the
 * page of results that the request asks for, and with other results for another query: so does this
 * mock, which names the query in the result titles.
 */
function searchResultsTransformer(body, response) {
  const {q = '', firstResult = 0, numberOfResults = 10} = body;
  const results = response.results.slice(firstResult, firstResult + numberOfResults);
  return {
    ...response,
    results: q ? results.map((result) => ({...result, title: `${result.title}: ${q}`})) : results,
  };
}

const api = new MockSearchApi(baseUrl);
api.searchEndpoint.addRequestTransformer(searchResultsTransformer, searchFacetTransformer);
api.facetSearchEndpoint.addRequestTransformer(searchFacetSearchTransformer);

const app = express();

// The app and this server run on different ports, so client-side calls are
// cross-origin. Without these headers the browser rejects every response and the
// engine silently falls back to whatever state the server already rendered.
app.use((_req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', '*');
  next();
});
app.options('*splat', (_req, res) => res.sendStatus(204));

// Playwright polls this route to know when the server is ready.
app.get('/health', (_req, res) => res.status(200).send('ok'));
app.use(createMiddleware(...api.handlers));

app.listen(port, () => console.log(`Mock API server running at ${baseUrl}`));
