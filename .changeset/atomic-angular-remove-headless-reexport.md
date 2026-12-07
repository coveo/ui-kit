---
'@coveo/atomic-angular': major
---

`@coveo/atomic-angular` no longer re-exports the `@coveo/headless` API, so it only exports its Angular components, `AtomicAngularModule`, `Bindings` and `i18n`, like Atomic React. Import Headless types and functions, such as `Result` or `buildSearchEngine`, from `@coveo/headless` instead, and add `@coveo/headless` to your app's dependencies if it isn't there yet.

See the upgrade guide, "Atomic Angular".
