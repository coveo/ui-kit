---
'@coveo/thermidor': minor
---

Drop an `updateDataModel` operation again when it carries an `analyticsRef` the app's contract doesn't declare, like any other undeclared field. The same applies to a node state in a `createSurface`'s inline `dataModel`, which is left out. Before taking this release, move the app to a schema that declares `analyticsRef`: `@coveo/thermidor-schema` or `@coveo-platform/thermidor-private-schema` 1.0.0-beta.63 or later.
