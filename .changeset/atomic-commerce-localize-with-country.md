---
'@coveo/atomic': major
'@coveo/atomic-react': major
'@coveo/atomic-angular': major
---

`atomic-commerce-interface` and `atomic-commerce-recommendation-interface` now format numbers, currencies and dates with the language and the country of the commerce context, for example `en-CA` rather than `en`, and use Atomic's regional translations when they exist. The `localize-with-country` attribute and `localizeWithCountry` property, which opted in to this in v3, are removed: remove them from your interfaces. Storefronts whose country is not the language's home region render differently, for example `CHF 1'000.10` rather than `1.000,10 CHF` with `de` and `CH`.

See the upgrade guide, "Regional formatting in commerce interfaces".
