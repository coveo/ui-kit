---
'@coveo/atomic': minor
---

`atomic-modal`, `atomic-facet-popover` and `atomic-popover` no longer render `atomic-focus-trap`: they trap the focus themselves, with the same behavior. The modal's `role="dialog"`, `aria-modal` and `aria-labelledby` attributes are now on a `div` that takes no space in the layout. When an open modal fails and renders its error, the rest of the page is no longer left `inert` and hidden from assistive technologies. An open facet popover that a search error or a facet without values removes now comes back closed, instead of open and taking the focus.
