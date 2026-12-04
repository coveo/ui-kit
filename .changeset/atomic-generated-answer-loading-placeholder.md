---
'@coveo/atomic': patch
---

`atomic-generated-answer` and `atomic-insight-generated-answer` now show their panel as soon as an answer starts generating, with a loading placeholder in place of the answer, instead of appearing all at once when the first text arrives. With `agent-id`, the panel takes its final fixed-height layout right away and shows the agent's progress steps, so the results below it no longer jump when the answer starts.
