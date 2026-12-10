---
'@coveo/atomic': major
---

The `updateLocale` method of `atomic-commerce-interface` and `atomic-commerce-recommendation-interface` no longer accepts separate `language`, `country` and `currency` arguments. Pass an object instead, for example `updateLocale({language: 'fr', country: 'CA', currency: 'CAD'})`, where each property is optional. A call with separate arguments, or with no argument, logs an error through the engine logger and changes nothing.

See the upgrade guide, "Interface components".
