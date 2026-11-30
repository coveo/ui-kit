---
'@coveo/headless': patch
---

Under a selected category, commerce facet requests now send the number of child values to return in `numberOfValues` as well as in `retrieveCount`. The Commerce API counts with `retrieveCount` today and with `numberOfValues` once it stops reading `retrieveCount`, so results stay the same before and after. Until now, two requests sent a different `numberOfValues`: a shared link to a category, and a category picked in facet search after a "show more".
