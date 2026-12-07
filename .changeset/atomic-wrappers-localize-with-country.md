---
'@coveo/atomic-react': major
'@coveo/atomic-angular': major
---

The `localizeWithCountry` property of the commerce interface and commerce recommendation interface components is removed from Atomic React and Atomic Angular: remove it from your interfaces. These components now always format numbers, currencies and dates with the language and the country of the commerce context, for example `en-CA` rather than `en`, and use Atomic's regional translations, such as `pt-BR`, when they exist. Register custom strings under the regional code.

See the upgrade guide, "Regional formatting in commerce interfaces".
