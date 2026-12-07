---
'@coveo/atomic': major
---

The `fields-to-include-in-citations` attribute of `atomic-generated-answer` and `atomic-insight-generated-answer` now accepts only a JSON array, such as `fields-to-include-in-citations='["author", "date"]'`, like `fields-to-include` on the interfaces. A value that isn't a JSON array, such as `author,date` or `author`, is ignored: it logs a parse warning, and the citations get only the fields that Atomic always requests. The `fieldsToIncludeInCitations` property now accepts only an array of strings, and ignores a string value. See the upgrade guide, "Comma-separated `fields-to-include-in-citations`".
