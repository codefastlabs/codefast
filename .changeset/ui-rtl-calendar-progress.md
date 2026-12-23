---
"@codefast/ui": patch
---

Mirror two more parts under right to left.

- `Calendar` takes the direction of its arrow keys from `DirectionProvider`; `dir` on the calendar still wins.
- `Progress` fills from the right under `dir="rtl"`.
