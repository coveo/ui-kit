---
'@coveo/headless': minor
'@coveo/atomic': patch
---

Search Agent requests now honor the existing `search.proxyBaseUrl` configuration, like Answer API requests. When a generated answer uses an `agentId` (as `atomic-generated-answer` does with `agent-id`), the `POST /api/v1/organizations/{org}/agents/{agentId}/answer` and `POST /api/v1/organizations/{org}/agents/{agentId}/follow-up` requests now go to `proxyBaseUrl` when it is set, instead of `{org}.org.coveo.com`. If your engine already sets `proxyBaseUrl`, your proxy must relay both endpoints, including their streamed `text/event-stream` responses, before you upgrade.
