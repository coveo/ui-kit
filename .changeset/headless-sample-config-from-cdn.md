---
'@coveo/headless': minor
---

Fetch the sample organization's credentials at runtime. `getSampleSearchEngineConfiguration`, `getSampleCommerceEngineConfiguration`, `getSampleInsightEngineConfiguration` and `getSampleRecommendationEngineConfiguration` now return a promise: each call fetches the organization ID and the current public API key from `https://static.cloud.coveo.com/sample-config/v1/sample-config.json`, so the samples keep working when the key is rotated. The package no longer ships a sample API key. Await the getter before you build the engine, for example `buildSearchEngine({configuration: await getSampleSearchEngineConfiguration()})`.
