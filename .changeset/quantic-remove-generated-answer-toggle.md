---
'@coveo/quantic': major
---

`QuanticGeneratedAnswer` no longer has a `withToggle` property, and the toggle that let end users turn the generated answer on or off is removed. The generated answer is now always shown, and the hidden state saved in the session storage is no longer read. Remove `with-toggle` from every `c-quantic-generated-answer` in your components. If you need to save space, set `collapsible` to show a shorter answer that end users can expand. `collapsible` has no effect when the component has an `agent-id` and follow-up questions are enabled, so these answers can't be shortened.

The custom labels `quantic_ShowGeneratedAnswer`, `quantic_GeneratedAnswerIsHidden`, `quantic_GeneratedAnswerOn` and `quantic_GeneratedAnswerOff` are removed. If you overrode or translated them in your org, delete those overrides and translations.

If you install Quantic with npm, delete the `quantic/lwc/quanticGeneratedAnswerToggle` folder from your project's package directory before you deploy. The installer adds and replaces files but doesn't delete removed bundles, and the leftover bundle imports the removed labels, so the deployment fails.

See the upgrade guide, "Quantic generated answer".
