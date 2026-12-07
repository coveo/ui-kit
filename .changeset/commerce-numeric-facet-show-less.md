---
'@coveo/headless': patch
---

Commerce numeric facets now always report `canShowLessValues` as `false`. The Commerce API ignores the number of values requested for a numeric facet, so showing fewer values can't shorten its list of ranges. Without this fix, once the Commerce API stops returning `numberOfValues` on numeric facets, planned for June 2027, a numeric facet with two or more ranges and one of them unselected would report `true`, and an interface that reads it would show a "Show less" option that has no effect.
