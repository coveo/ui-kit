---
'@coveo/quantic': patch
---

`QuanticRecentQueriesList` now shows at most `max-length` queries, whether it is placed before or after `QuanticSearchBox`. Both components used to set the size of the recent queries history they share, so the last one to initialize won: the list could show up to 20 queries, or cut the search box's history to its `max-length`.

The history saved in localStorage now keeps up to 1000 queries, whatever components are on the page. `max-length` only limits how many queries the list displays, not how many are kept. `QuanticSearchBox` still suggests recent queries from the 20 most recent ones only.
