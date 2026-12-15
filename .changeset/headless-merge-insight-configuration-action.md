---
'@coveo/headless': major
---

The insight engine now sets the insight configuration ID and fetches the insight interface with a single action, and no longer dispatches `insightConfiguration/set`. If your code matches that action by its type string, for example in a Redux middleware, match `insight/interface/fetch/pending` and, when `action.meta.arg` is defined, read the ID from `action.meta.arg.insightId`. `action.meta.arg` is undefined when `fetch` fetches the interface again. You don't need to change how you build the engine or call `fetch`.

See the upgrade guide, "Insight configuration action type".
