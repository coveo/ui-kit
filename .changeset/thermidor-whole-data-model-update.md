---
'@coveo/thermidor': minor
---

Apply an A2-UI 1.0 `updateDataModel` that replaces a surface's whole data model, one without a `path` or at `"/"`, to `session.state`, as a renderer applies it. A null value empties the data model; any other value must be `{state: {…}}`, the state of each node under `state` valid against its contract, or the whole update is dropped. `session.state` used to ignore such an update, while the renderer stream forwarded it.
