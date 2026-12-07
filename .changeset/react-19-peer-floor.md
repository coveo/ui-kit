---
'@coveo/atomic-react': major
'@coveo/headless-react': major
---

Atomic React and Headless React now require React 19 and no longer support React 18, which hasn't had a release since April 2024: their `react` and `react-dom` peers declare `^19`, and the optional `@types/react` and `@types/react-dom` peers declare `^19` too. Upgrade React and React DOM to 19 before you upgrade.

See the upgrade guide, "React 19".
