---
'@coveo/headless': patch
---

The search URL serializer behind `buildUrlManager` and `buildSearchParameterSerializer` now gives back the search it wrote. A facet id that holds `&`, `=` or a line break, or is named `__proto__`, keeps its selection; manual numeric ranges (`mnf`) are written as `mnf-<id>=<start>..<end>` and read back as one range; a lone surrogate in the query or a facet value no longer makes `serialize` throw. A hand-edited fragment, such as `#q=100%` or `#f=x`, no longer makes `buildUrlManager` or `synchronize` throw: the pair that cannot be read is ignored, and the rest of the search is kept.
