---
'@coveo/atomic': major
---

`atomic-commerce-interface` no longer writes the Commerce API's default page size and sort to the URL: after the first response, the URL holds only the parameters that the shopper changed. Links that carry `perPage` or `sortCriteria` still restore them, and an explicit pick of the relevance sort now appears as `sortCriteria=relevance`. If your code reads `perPage` or `sortCriteria` from the URL, read the sort and page size from Headless instead.

See the upgrade guide, "Default parameters in commerce URLs".
