---
'@coveo/headless': major
---

The insight attached results actions have new types: `insight/attachToCase/setAttachedResults`, `insight/attachToCase/attach` and `insight/attachToCase/detach` become `insight/attachedResults/setAttachedResults`, `insight/attachedResults/attach` and `insight/attachedResults/detach`. The action creators of `loadAttachedResultsActions` and their payloads don't change. If your code matches these actions by their type string, use the new types. See the upgrade guide, "Attached results action types".
