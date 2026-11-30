---
'@coveo/atomic': patch
---

Atomic no longer writes its built-in SVG icons into HTML attributes. Components with an icon property no longer set the icon attribute on the host when it is unset, and the `atomic-icon` elements that Atomic renders internally no longer carry the SVG markup in an `icon` attribute. Icon values that you set yourself still reflect to their attributes. There is no API change.
