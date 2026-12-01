---
'@coveo/atomic-hosted-page': major
'@coveo/atomic-legacy': major
'@coveo/auth': major
'@coveo/bueno': major
'coveo.analytics': major
'@coveo/create-atomic': major
'@coveo/create-atomic-component': major
'@coveo/create-atomic-component-project': major
'@coveo/create-atomic-result-component': major
'@coveo/create-atomic-rollup-plugin': major
'@coveo/create-ui': major
'@coveo/quantic': major
'@coveo/relay': major
'@coveo/shopify': major
---

The package now requires Node.js 24 (24.11.0 or later) and no longer supports earlier Node.js versions: its `engines` field declares `^24.11.0`. Node.js 20 reached its end of life in April 2026, and Node.js 22 reaches it in April 2027. Run your build, your tests and any server-side code that uses the package on Node.js 24.11.0 or later before you upgrade.

See the [v3 to v4 upgrade notes for the other UI-Kit packages](https://github.com/coveo/ui-kit/blob/main/docs/upgrade-from-v3-to-v4.md), "Node.js 24".
