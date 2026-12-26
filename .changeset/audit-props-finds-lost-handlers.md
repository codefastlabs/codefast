---
"@codefast/cli": minor
---

`audit:props` also reports a handler (`on…`) or a `ref` that a component sets beside a spread of its own props, when a
caller can pass one too, since one of the two is lost. A project can get new findings: compose the two, or `Omit` the
prop from the props type.
