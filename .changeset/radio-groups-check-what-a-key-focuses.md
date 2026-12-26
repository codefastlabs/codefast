---
"@codefast/ui": minor
---

In `RadioGroup` and `RadioCards`, Home, End, Page Up and Page Down check the radio they move to, as the arrow keys do.

- **Breaking:** in React Server Components, a server file that renders either group → one that starts with
  `"use client"`. Add that line, or move the group to a file that has it.
