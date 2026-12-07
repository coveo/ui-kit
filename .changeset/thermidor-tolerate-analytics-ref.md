---
'@coveo/thermidor': patch
---

An `updateDataModel` operation that carries an `analyticsRef` the app's contract doesn't declare, as with `@coveo/thermidor-schema` versions before 1.0.0-beta.63, is now applied without that field instead of being dropped whole. This tolerance is temporary. Any other undeclared field, a wrong type or a missing required field still drops the operation.
