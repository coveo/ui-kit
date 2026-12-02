---
'@coveo/headless': patch
---

Under a selected category, commerce facet requests now send the number of child values to return in `numberOfValues` as well as in `retrieveCount`, so results stay the same once the Commerce API stops reading `retrieveCount`.
