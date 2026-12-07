---
'@coveo/thermidor': patch
---

Keep a component's state when an `updateDataModel` operation carries an `analyticsRef` the app's contract doesn't declare, as with `@coveo/thermidor-schema` versions before 1.0.0-beta.63: the field is left out instead of the whole operation being dropped. This tolerance is temporary. Any other undeclared field, a wrong type or a missing required field still drops the operation.
