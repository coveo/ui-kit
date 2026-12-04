---
'@coveo/headless': patch
---

The commerce URL manager now notifies its subscribers when the sort keeps the same fields in a different priority, or when a category facet selects the same values in a different order. It used to treat these fragments as equivalent, so the URL kept the previous sort or category path.

The commerce and search parameter serializers now tolerate a `%` that doesn't start a valid escape in the query or a facet value. They keep that `%` as typed and still decode the valid escapes around it, so a hash such as `#q=100%` no longer throws `URIError: URI malformed` when a URL manager is built, and `#f-brand=caf%C3%A9%` restores `café%`. A value that isn't valid UTF-8 is kept as typed.
