---
'@coveo/atomic': major
---

The search boxes now render a suggestion only when its `content` is an `Element`, and `SearchBoxSuggestionElement.content` is typed `Element`: they leave out a suggestion whose `content` is anything else, such as a Stencil `VNode`, and log a warning. The internal `atomic-suggestion-renderer` component is removed and `@coveo/atomic` no longer depends on `@coveo/atomic-legacy`, so a page with a search box no longer downloads the Stencil runtime. If a custom suggestion component returns Stencil JSX, create its `content` with `document.createElement` instead.

See the upgrade guide, "Content of a search box suggestion".
