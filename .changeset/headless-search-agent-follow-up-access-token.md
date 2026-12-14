---
'@coveo/headless': patch
'@coveo/atomic': patch
---

Search Agent follow-up questions, asked from a generated answer with an `agentId` (as `atomic-generated-answer` does with `agent-id`), now send the access token the engine holds when the question is asked, so they keep working after Headless renews the token or the application sets a new one. They previously sent the token the engine held when the generated answer controller was built. Follow-up questions also use the organization, environment and `search.proxyBaseUrl` that the engine holds at that time.
