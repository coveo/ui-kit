---
'@coveo/converse': patch
---

A surface snapshot that replaces an earlier one with the same `messageId` no longer erases a valid `turnOpeningActions` or `concurrentActions` announcement when it sends that announcement malformed. The earlier announcement stays, as ADR-019 specifies, so a `NextActionsBar` action still opens a turn and a cached concurrent action keeps its cache policy.
