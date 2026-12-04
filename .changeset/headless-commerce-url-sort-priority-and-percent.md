---
'@coveo/headless': patch
---

The commerce URL manager now notifies its subscribers when the sort keeps the same fields in a different priority, or when a category facet selects the same values in a different order. It used to treat these fragments as equivalent, so the URL kept the previous sort or category path. The commerce parameter serializer also keeps a value as typed when it isn't a valid URI component, so a hash such as `#q=100%` no longer throws `URIError: URI malformed` when the URL manager is built.
