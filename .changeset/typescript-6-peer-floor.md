---
'@coveo/headless': major
'@coveo/atomic': major
---

Headless and Atomic now require TypeScript 6 or 7 when your project uses TypeScript, and no longer support TypeScript 5, which hasn't had a release since September 2025: their optional `typescript` peer declares `^6 || ^7` instead of `>=5.0.0`. JavaScript projects aren't affected. Upgrade TypeScript to 6.0 or later before you upgrade.

See the upgrade guide, "TypeScript 6".
