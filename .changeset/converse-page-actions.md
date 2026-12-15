---
'@coveo/converse': minor
---

Dispatch analytics actions from the app's own pages, such as a product view, a cart change or a purchase, with `session.dispatchAction`.

- A page action is `{event: {name, context}}`, one of the actions of your contracts' `SessionShell` other than `initialize`, typed with the schema's `SessionShellAction`, checked by the new `PageAction` and validated against its contract. An unknown name, `initialize` or an invalid payload is dropped with a development warning.
- It needs no surface or session token, so a page can dispatch it as it loads. It is sent at once, with `keepalive`, and nothing from its answer is applied.
- While `SessionShellAction` includes `initialize`, as in `@coveo/converse-schema` 1.0.0-beta.66, type a function parameter or an imported value with `PageAction<typeof ComponentContractsSchema>`.
- The endpoint doesn't accept page actions yet: until it does, each one fails, and only a development build warns.
