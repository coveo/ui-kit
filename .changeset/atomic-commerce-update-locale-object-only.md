---
'@coveo/atomic': major
---

The `updateLocale` method of `atomic-commerce-interface` and `atomic-commerce-recommendation-interface` no longer accepts separate `language`, `country` and `currency` arguments. Pass an object instead, for example `updateLocale({language: 'fr', country: 'CA', currency: 'CAD'})`, where each property is optional.

See the upgrade guide, "Interface components".
