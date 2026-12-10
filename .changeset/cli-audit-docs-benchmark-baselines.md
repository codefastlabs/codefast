---
"@codefast/cli": patch
---

`audit:docs` now reads Markdown under `benchmarks/*/baselines/`; keep generated benchmark notes out of it by moving them
under a `bench-results/` or `fixtures/` folder.
