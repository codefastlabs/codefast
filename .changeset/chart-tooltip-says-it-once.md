---
"@codefast/ui": patch
---

A chart's tooltip says each thing once.

- The heading is the value on the axis with `shared={false}`, in radial bars and over a hidden axis too. It is gone
  where it repeated the only row's name.
- A number has the `unit` of its series.
- A year on a scatter chart's axis reads 2021, not 2,021.
