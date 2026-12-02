---
'@coveo/quantic': minor
---

Deprecate the `withToggle` property of `QuanticGeneratedAnswer`. Version 4 removes it, and the generated answer is always shown. To save space, set `collapsible` instead. `collapsible` has no effect when the component has an `agent-id` and follow-up questions are enabled.
