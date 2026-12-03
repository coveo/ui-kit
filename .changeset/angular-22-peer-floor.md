---
'@coveo/atomic-angular': major
---

Atomic Angular now supports Angular 22 only, and no longer supports Angular 18 to 21: its `@angular/core` and `@angular/common` peers declare `^22`. Angular 18 hasn't had a release since September 2025, and the build tools of Angular 19, 20 and 21 accept only TypeScript versions earlier than 6.0, which Atomic now requires. Update your app to Angular 22 before you upgrade.

See the upgrade guide, "Angular 22".
