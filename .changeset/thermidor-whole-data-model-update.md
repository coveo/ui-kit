---
'@coveo/thermidor': minor
---

Apply to `session.state` the whole data models that a renderer applies:

- An A2-UI 1.0 `updateDataModel` that replaces a surface's whole data model, one without a `path` or at `"/"`. A null value empties the data model; any other value must be `{state: {…}}`, the state of each node under `state` valid against its contract, or the whole update is dropped. `session.state` used to ignore such an update, while the renderer stream forwarded it.
- A `createSurface`'s inline `dataModel`, the surface's initial data model, as Agent Gateway sends it. Each node's state under `state` that its contract accepts starts the surface's state; one that fails is left out on its own. `session.state` used to ignore it, so a surface's initial component state appeared there only once an `updateDataModel` wrote it.
