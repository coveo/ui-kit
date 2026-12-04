---
'@coveo/atomic': major
---

`atomic-commerce-interface` no longer writes the Commerce API's default page size and sort to the URL: after the first response, the URL holds only the parameters that the shopper changed. Links that carry `perPage` or `sortCriteria` still restore them, and an explicit pick of the relevance sort now appears as `sortCriteria=relevance`. When a response changes the page that was asked for, the URL takes the page from the response and replaces the current history entry instead of adding one. If your code reads `perPage` or `sortCriteria` from the URL, read the sort and page size from Headless instead.

See the upgrade guide, "Default parameters in commerce URLs".
