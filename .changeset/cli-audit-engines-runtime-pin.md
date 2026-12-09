---
"@codefast/cli": patch
---

`audit:engines` reads a private package's `engines.node` of `N.x` as the line it is deployed on rather than a floor: it
is held to the major `.node-version` names and is not listed among the floors CI plans legs for.
