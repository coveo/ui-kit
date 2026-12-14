---
'@coveo/headless': patch
---

Fix the search and commerce engines switching their `environment` to `prod` when their access token is renewed or updated. Renewing the token through `renewAccessToken`, dispatching `updateBasicConfiguration` without an `environment`, or calling `setAccessToken` on an SSR engine definition reset the environment, so an engine configured with `hipaa`, `stg` or `dev` sent its later requests to the production host. `updateBasicConfiguration` now changes the environment only when its payload sets one.
