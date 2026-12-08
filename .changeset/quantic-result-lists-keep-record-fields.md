---
'@coveo/quantic': patch
---

Always include the fields needed to open Salesforce records (`sfid`, `sfkbid`, `sfkavid`, `sfparentid` and `documenttype`) in `quantic-result-list`, `quantic-folded-result-list` and `quantic-recommendation-list`, whatever `fields-to-include` holds, so their result links open the Salesforce record. `quantic-result-label` now recognizes knowledge articles by `sfkbid` and `sfkavid`, the same way as `quantic-result-link`, instead of `sfknowledgearticleid`, so they keep their knowledge icon and label with a custom `fields-to-include`.
