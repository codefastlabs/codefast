---
"@codefast/cli": patch
---

`audit:tailwind-rtl` accepts `space-x-*` and `divide-x-*` without an `rtl:` reverse companion, which under Tailwind 4
puts the spacing on the wrong side.
