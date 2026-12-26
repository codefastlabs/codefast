---
"@codefast/ui": patch
---

Every part of a chart that has no color of its own takes one of the palette, in light and dark.

- Labels, the brush, error bars and reference lines can be read in both modes, and a `fill-*` class on a `Label` works.
- An `Area` with a `fill` and no `stroke` has no blue line of Recharts' own.
