---
'@coveo/atomic': major
'@coveo/atomic-react': major
'@coveo/atomic-angular': major
---

`atomic-generated-answer` and `atomic-insight-generated-answer` no longer have the `with-toggle` attribute, or the `toggle` part that let end users hide or show the answer. The answer is always shown, and the visibility saved in the local storage under `coveo-generated-answer-data` is no longer read. Remove `with-toggle` and any styles that target the `toggle` part. To save space, set `collapsible` on `atomic-generated-answer` or `atomic-insight-generated-answer`. `collapsible` has no effect on `atomic-generated-answer` when follow-up questions are enabled.

See the upgrade guide, "Generated answer".
