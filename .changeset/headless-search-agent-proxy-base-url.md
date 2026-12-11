---
'@coveo/headless': minor
'@coveo/atomic': patch
---

Search Agent requests now honor the existing `search.proxyBaseUrl` configuration, like Answer API requests:

- **Search Agent**: when a generated answer uses an `agentId` (as `atomic-generated-answer` does with `agent-id`), the `POST /api/v1/organizations/{org}/agents/{agentId}/answer` and `POST /api/v1/organizations/{org}/agents/{agentId}/follow-up` requests now go to `proxyBaseUrl` when it is set, instead of `{org}.org.coveo.com`. If your engine already sets `proxyBaseUrl`, your proxy must relay both endpoints, including their streamed `text/event-stream` responses, before you upgrade.
- **Follow-up access token**: follow-up questions now send the access token the engine holds when the question is asked, so they keep working after the token is renewed. They previously sent the token the engine held when the generated answer controller was built.
