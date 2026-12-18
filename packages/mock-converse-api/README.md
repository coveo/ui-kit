# Mock Converse API

Thin HTTP server wrapper around `@coveo/platform-mock-api` Converse handlers, exposed via [`@mswjs/http-middleware`](https://github.com/mswjs/http-middleware).

## Quick start

```bash
pnpm --filter @coveo/mock-converse-api build
pnpm --filter @coveo/mock-converse-api start
```

By default, the server listens on port `3456`.

```bash
PORT=4000 pnpm --filter @coveo/mock-converse-api start
```

## Routes

- `POST /converse`
- `POST /rest/organizations/:orgId/commerce/unstable/agentic/converse`

Supported prompts and response templates are inherited directly from
`@coveo/platform-mock-api/converse`.

## Making an action fail

A facet search (the `search` action of a `RegularFacet` or `CategoryFacet`) for one of these
words fails, so a client can show a failed action. Search a facet of the `water sports` answer:

| Search for | What the mock answers                                                                                                                |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `fail`     | HTTP `200` with a stream of one `RUN_ERROR` (`AGENT:INTERNAL_ERROR`), as Agent Gateway ends an action whose Commerce API call failed |
| `reject`   | HTTP `400` `AGENT:ACTION_NOT_APPLICABLE`, as Agent Gateway rejects an action before its stream starts                                |

The words match whole and ignore case and surrounding spaces. Neither failure changes the search
surface, and the next action is answered as usual.

## Declaring a catalog ID

As Agent Gateway does, the mock reads the catalog ID a request declares:

```json
"a2uiRendererCapabilities": {"1.0": {"supportedCatalogIds": ["https://schema.converse.coveo.com/a2-ui/v<version>/catalog.json"]}}
```

| The request declares                                                                          | What the mock answers                                              |
| --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| Nothing, an empty list, or only `THERMIDOR_CATALOG_ID`, the catalog ID without a version      | Every surface keeps the catalog ID without a version               |
| A list with at least one versioned catalog ID, one that matches `CONVERSE_CATALOG_ID_PATTERN` | Every surface carries the first versioned catalog ID of the list   |
| Any other list, such as one malformed ID                                                      | HTTP `400` `AGENT:CATALOG_NOT_SUPPORTED`, before the stream starts |

Agent Gateway refuses a schema version above its own. The mock serves every schema version.

## Log-only actions

As Agent Gateway does under Converse ADR-021, the mock announces `productClick` and `updateCart` as
log-only on each surface with a `ProductList`, `ProductCarousel`, `ProductSummary` or
`ProductResearchCard`, and `documentClick` on each surface with a `ProductResearchCard` or a
`ComparisonTable`:

```json
"metadata": {"concurrentActions": {"<surfaceId>": {"productClick": {"logOnly": true}, "updateCart": {"logOnly": true}}}}
```

It answers the page actions as log-only too: `productView`, `updateCart` and `purchase` sent with
no surface, as an app sends the actions of `SessionShell` from its own pages (converse-schema
ADR-033). As Converse ADR-022 has Agent Gateway do, it logs a page action whatever session keys it
carries, none or ones the mock doesn't know, and never starts a session for one. Its answer carries
the keys only when they are a session's.

It answers a log-only action at once, even while a turn streams, with an empty run
(`RUN_STARTED`, then `RUN_FINISHED`) that writes nothing. Outside tests, the server prints each one
with the `capture` and `clientId` of its request and its payload, so you can check the consent and
the `analyticsRef` a client sends:

```text
[log-only] productClick on <surfaceId>/<sourceComponentId> {"capture":true,"clientId":"…","payload":{…}}
[log-only] productView from the page {"capture":true,"clientId":"…","payload":{…}}
```

Each product, product child and related document of a `ProductResearchCard` or a `ComparisonTable`
carries an `analyticsRef`, as the analytics RFC describes for step 1:
`base64url('v1').base64url(content)`, where the content is compact JSON with sorted keys, as
agent-smith's encoder writes it: `{"position":1,"turnId":"…"}` for a product, and
`{"permanentid":"…","position":1,"turnId":"…"}` for a related document, whose `clickUri` stands in
for its permanentid. As Agent Gateway keeps only a prompt's turn id, an action's answer carries the
`turnId` of the prompt answer that created its surface; an answer on a surface no prompt created,
such as the shell's instant products, gets one of its own. Positions count from 1 across the answer,
products and documents apart, and a paginated list counts from the first product of its page, as
Headless and the analytics event schema do: the first product of the second page of 12 is at 13. A
child shares its parent's position.

The mock accepts a request whatever its `capture` and `clientId`.

## CORS and method handling

- `OPTIONS` on Converse routes returns `204` with permissive CORS headers.
- Non-`POST` methods on Converse routes return `405`.
- Other routes return `404`.

## Running tests

```bash
pnpm --filter @coveo/mock-converse-api test
```
