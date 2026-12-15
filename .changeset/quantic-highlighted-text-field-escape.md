---
'@coveo/quantic': patch
---

`QuanticResultHighlightedTextField` now displays a field value as written when the field has no highlights. Text between angle brackets, such as `<null>` in `Save fails with <null> response`, was parsed as HTML and disappeared. Markup and HTML entities in such a value are now shown as text too: `<b>x</b>` no longer renders bold, and `AT&amp;T` displays as written instead of `AT&T`.
