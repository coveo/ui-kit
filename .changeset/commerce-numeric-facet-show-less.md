---
'@coveo/headless': patch
---

Commerce numeric facets now keep `canShowLessValues` at `false` once the Commerce API stops returning their `numberOfValues`, planned for June 2027. Without this fix, a numeric facet with two or more ranges and one of them unselected would report `true`, and an interface that reads it would show a "Show less" option for that facet. Nothing changes until then, and you don't need to do anything.
