---
'@coveo/atomic': major
'@coveo/atomic-angular': major
'@coveo/atomic-react': major
---

The `closeRelevanceInspector()` method of `atomic-search-interface` is removed, along with the same method on its Angular wrapper and the `closeRelevanceInspector` prop of the Atomic React `AtomicSearchInterface` and `SearchInterfaceWrapper` types. Delete the call: the relevance inspector closes from its own dialog. The internal `atomic-smart-snippet-source` component also drops its `onSelectSource`, `onBeginDelayedSelectSource` and `onCancelPendingSelectSource` properties: listen to its `select-source`, `begin-delayed-select-source` and `cancel-pending-select-source` events instead.

See the upgrade guide, "Interface components" and "Other components".
