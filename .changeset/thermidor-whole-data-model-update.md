---
'@coveo/thermidor': minor
---

Apply to `session.state` the whole data models that a renderer applies:

- An A2-UI 1.0 `updateDataModel` that replaces a surface's whole data model, one without a `path` or at `"/"`. A null value empties the data model. Of any other value, `session.state` keeps only `state`, the state of each node under it valid against its contract, or the whole update is dropped; what sits beside `state`, such as `isLoading`, is left to the renderer and to `session.surfaces`. `session.state` used to ignore such an update, while the renderer stream forwarded it.
- A `createSurface`'s inline `dataModel`, the surface's initial data model, as Agent Gateway sends it. Each node's state under `state` that its contract accepts starts the surface's state; one that fails is left out on its own. `session.state` used to ignore it, so a surface's initial component state appeared there only once an `updateDataModel` wrote it.

Within one surface snapshot, each write is now validated against the components declared before it, so the same messages give the same `session.state` whether they arrive in one snapshot or several. A write for a node that only a later message of the snapshot declares is dropped, as it was when sent in a separate snapshot.

Both tolerate an `analyticsRef` the contract doesn't declare, as a single-path `updateDataModel` already does: it is left out of the node's state instead of failing it.
