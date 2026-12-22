---
'@coveo/converse': patch
---

Cancelling a session, superseding a concurrent action or aborting an action stream no longer raises an unhandled `AbortError` promise rejection. In Node, under the default `--unhandled-rejections=throw`, that rejection could crash a server-side rendering process; in browsers, it logged `Uncaught (in promise) AbortError` on every cancel.
