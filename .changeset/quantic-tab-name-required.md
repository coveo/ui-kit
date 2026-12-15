---
'@coveo/quantic': major
---

The `name` property of `c-quantic-tab` is now required, and a tab no longer uses its `label` as its identifier. On a localized page, that fallback changed the `#tab=` URL parameter and the `originLevel2` with the language, which broke shared links. A tab without `name` now logs an error and displays the component error. Set `name` on every `c-quantic-tab`, using the value of its `label` in your default language to keep the same identifier. See the upgrade guide, "`name` of `c-quantic-tab`".
