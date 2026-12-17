---
'@coveo/headless': patch
---

The `answerId` parameter of the `logCopyToClipboard`, `logCitationClick` and `logCitationHover` methods of the `GeneratedAnswer` controller is optional, and calling them without it is no longer deprecated. When you omit `answerId`, the event is logged for the main generated answer. `logCitationClick` no longer logs a deprecation warning when you call it without `answerId`.
