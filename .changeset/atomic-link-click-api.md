---
'@coveo/atomic': minor
---

Add a public `clickLink()` method to `atomic-result-link` and `atomic-product-link`. It clicks the link the component renders and logs the click, the same way a user would. Pass `{newTab: true}` to open the link in a new tab. Use it instead of querying the `a` element inside these components, whose markup will change in version 4. `atomic-result`, `atomic-recs-result`, `atomic-product` and the instant results components now use it. Selecting an instant result whose template uses an `atomic-ipx-result-link` now opens that link, and clicking an `atomic-result` or `atomic-recs-result` card opens it when the result template's link slot holds an `atomic-ipx-result-link`.
