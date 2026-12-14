---
'@coveo/converse': minor
---

Add the `catalogId` session option. Every converse request sends it as `a2uiRendererCapabilities` (`{"1.0": {"supportedCatalogIds": [catalogId]}}`), and the endpoint writes it on every surface. Pass the catalog ID your contract package exports, such as `CONVERSE_CATALOG_ID`, and register your renderer's catalog under the same ID. When the endpoint refuses the catalog ID (`400` `AGENT:CATALOG_NOT_SUPPORTED`), the request's error starts with `Catalog not supported` and names the schema version the endpoint serves.

**Breaking:** `catalogId` is required in `SessionConfig` and `PrivateSessionConfig`. `createSession` and `createPrivateSession` throw when it is missing or blank.
