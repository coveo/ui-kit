---
'coveo.analytics': major
---

`coveo.analytics/react-native` no longer bundles the `react-native-get-random-values` polyfill. React Native apps must install a `crypto.getRandomValues` polyfill, such as `react-native-get-random-values` or `expo-crypto`, and import it before importing `coveo.analytics/react-native`. Without one, creating a visitor ID throws an error that names both options. The import path and its exports don't change.

See the [v3 to v4 upgrade notes for the other UI-Kit packages](https://github.com/coveo/ui-kit/blob/main/docs/upgrade-from-v3-to-v4.md), "React Native polyfill".
