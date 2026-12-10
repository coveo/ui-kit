---
'@coveo/headless': patch
---

A commerce regular facet's value search no longer fails before sending its request when the latest search or listing response stopped returning the facet. It now sends the facet ID as `field`, like a category facet's value search in the same case. Filter suggestions for a regular facet, which failed the same way, now send their request too.
