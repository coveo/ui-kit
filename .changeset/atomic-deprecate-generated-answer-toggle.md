---
'@coveo/atomic': minor
---

Deprecate the `with-toggle` attribute of `atomic-generated-answer` and `atomic-insight-generated-answer`. Version 4 removes it, and the generated answer is always shown. Setting it now logs a warning through the engine logger, once per engine. To save space, set `collapsible` instead.
