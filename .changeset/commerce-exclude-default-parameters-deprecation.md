---
'@coveo/headless': minor
---

The `excludeDefaultParameters` prop of the commerce parameter and URL managers is deprecated. The next major version removes it and always excludes default parameters, so the state of these managers only holds the parameters that were set explicitly. This also changes the behavior when you omit the prop, which defaults to `false` today. Set the prop to `true` to get the version 4 behavior now, and read the effective sort and page size from the `Sort` and `Pagination` sub-controllers. Setting it to `false` now logs a deprecation warning once per engine.
