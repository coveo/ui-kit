---
'@coveo/thermidor': minor
---

The `zod` peer range is now `^3.25.76`, so an app installs Zod 3: A2UI, which renders the session's stream, supports only Zod 3. Zod 4 no longer satisfies the range. Contracts schemas built with the `zod/v4` subpath that Zod 3.25.76 ships, such as those of `@coveo/thermidor-schema`, keep working, as Zod 3 schemas do.
