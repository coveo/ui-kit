---
"@coveo/quantic": major
---

Three Quantic properties are renamed to match the rest of the library, and the old names are removed. In `c-quantic-result-link`, use `field` instead of `displayedField`. In `c-quantic-refine-toggle`, use `tooltip` instead of `title`. In `c-quantic-smart-snippet`, use `max-collapsed-height` instead of `maximum-snippet-height`.

Two internal names change too. The `c/searchBoxStyle` CSS module is renamed `c/quanticSearchBoxStyles`: if your own CSS does `@import 'c/searchBoxStyle';`, import `c/quanticSearchBoxStyles` instead. The citation hover event that the internal `c-quantic-generated-answer-body` fires is renamed from `quantic__citationhover` to `quantic__generatedanswercitationhover`, so it no longer shares a name with the `c-quantic-citation` event; update any custom listener on that component.

See the upgrade guide, "Quantic property renames".
