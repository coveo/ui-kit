---
'@coveo/converse': minor
---

**Breaking:** The library is now the Converse SDK, published as `@coveo/converse`. Its last release as `@coveo/thermidor` is 0.13.0, and that package gets no further releases. To upgrade, replace `@coveo/thermidor` with `@coveo/converse` in your dependencies and imports, and `@coveo/thermidor/private` with `@coveo/converse/private`. The API is otherwise unchanged; development warnings now start with `[converse]` instead of `[thermidor]`.
