---
'@coveo/atomic': major
---

The search boxes now render a suggestion only when its `content` is an `Element`: a Stencil `VNode` no longer renders, and `SearchBoxSuggestionElement.content` is typed `Element`. The internal `atomic-suggestion-renderer` component is removed and `@coveo/atomic` no longer depends on `@coveo/atomic-legacy`, so a page with a search box no longer downloads the Stencil runtime. If a custom suggestion component returns Stencil JSX, render its content to an `Element` instead, as the built-in suggestions do.

See the upgrade guide, "Search box suggestions".
