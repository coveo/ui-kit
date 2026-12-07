---
'@coveo/headless': major
'@coveo/atomic': major
---

Headless and Atomic now require TypeScript 6 when your project uses TypeScript, and no longer support TypeScript 5, which hasn't had a release since September 2025: their optional `typescript` peer declares `^6` instead of `>=5.0.0`. JavaScript projects aren't affected. Use TypeScript 6 before you upgrade: TypeScript 7 isn't supported yet.

See the upgrade guide, "TypeScript 6".
