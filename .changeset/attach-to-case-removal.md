---
'@coveo/headless': major
---

The `buildAttachToCase` controller and its `AttachToCase`, `AttachToCaseOptions` and `AttachToCaseProps` types are removed from `@coveo/headless/insight`. Build one `buildAttachedResults` controller for the case instead, and pass the result to its `isAttached`, `attach` and `detach` methods. See the upgrade guide, "`AttachToCase` controller".
