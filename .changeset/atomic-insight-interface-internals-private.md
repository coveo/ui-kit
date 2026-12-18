---
'@coveo/atomic': major
---

The `store` property and the `registerFieldsToInclude` method of `atomic-insight-interface` are removed, since they are internal. In a custom component, use the `store` of the bindings that `initializeBindings` returns. To register more fields with the engine, dispatch `loadFieldActions(engine).registerFieldsToInclude` from `@coveo/headless/insight`. The interface still registers the fields of its `fields-to-include` attribute on its own.

See the upgrade guide, "Interface components".
