---
"@codefast/tv": patch
---

A compound condition matches every spelling its variant group reads alike, as in `tailwind-variants` 4.1.0.

- `cols: 1` matches `"1"`, `true` matches `"true"`, and `false` matches `"false"` and `""`.
- A component that adds `slots` to a parent without them puts its own `base` last, so it wins, as in 4.2.0.
