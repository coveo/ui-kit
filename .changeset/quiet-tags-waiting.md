---
"@coveo/atomic": minor
---

Log a warning when an Atomic tag inside a search, commerce, commerce recommendation, insight or recommendation interface is still undefined 5 seconds after the interface starts waiting for its children. Until now, initialization waited silently. The warning names the interface and the tag, and shows how to register the tag through its per-component entry point, `@coveo/atomic/components/<tag-name>`, or, when the CDN script or `defineCustomElements()` registers it, says to check that its code loaded. It goes through the engine's logger, so the engine's log level applies. Each tag is reported once per page, and initialization still finishes as soon as the tag is defined.
