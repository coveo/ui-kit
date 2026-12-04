---
'@coveo/quantic': minor
---

Deprecate the `withToggle` property of `QuanticGeneratedAnswer`, and log a warning in the console once per page when it is set. Version 4 removes it, and the generated answer is always shown. To save space, set `collapsible` instead. `collapsible` has no effect when the component has an `agent-id` and follow-up questions are enabled.
