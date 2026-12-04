---
'@coveo/atomic': major
'@coveo/atomic-angular': major
---

The `scrollToTop` method of `atomic-commerce-interface` is removed, since it is internal, along with the same method on its Angular wrapper. To scroll to the top of the page yourself, call `scrollIntoView()` on the element that the `scroll-container` property selects. The pager and products-per-page components still scroll to that element when they change the page.

See the upgrade guide, "Interface components".
