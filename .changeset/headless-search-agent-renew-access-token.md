---
'@coveo/headless': patch
'@coveo/atomic': patch
---

Search Agent requests of a generated answer with an `agentId` (as `atomic-generated-answer` does with `agent-id`) now renew an expired access token with `renewAccessToken`, as search requests do. Before it sends a follow-up question or retries the answer, Headless renews a token that expires within a minute. When the Search Agent API rejects the token of an answer or follow-up request (HTTP 401 or 419), Headless renews it and sends the request once more. These requests previously sent the expired token, so follow-up questions failed until the next query.
