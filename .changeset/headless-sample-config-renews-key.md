---
'@coveo/headless': minor
---

Let the sample engine configurations keep working after the public sample API key is rotated. `getSampleSearchEngineConfiguration`, `getSampleCommerceEngineConfiguration`, `getSampleInsightEngineConfiguration` and `getSampleRecommendationEngineConfiguration` now set `renewAccessToken`: when the Search API rejects the built-in key, the engine fetches the current key from `https://static.cloud.coveo.com/sample-config/v1/sample-config.json` and retries the request with it.
