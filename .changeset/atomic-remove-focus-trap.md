---
'@coveo/atomic': major
'@coveo/atomic-react': major
'@coveo/atomic-angular': major
---

The `atomic-focus-trap` component is removed, along with its React and Angular wrappers. Atomic's own modals and facet popovers still trap the focus without it. If you used `atomic-focus-trap` in your own modals, use the native `<dialog>` element opened with `showModal()`, set the `inert` attribute on the content to hide, or use a focus trap library such as `focus-trap` instead.

See the upgrade guide, "Other components".
