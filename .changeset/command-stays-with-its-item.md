---
"@codefast/ui": minor
---

A `Command` leaves the page where it is, and Enter runs the item a screen reader names.

- **Breaking:** in React Server Components, a server file that imports from `@codefast/ui/command` → one that starts
  with `"use client"`. Add that line, or move the command list to a file that has it.
- The page no longer jumps to an inline `Command` as it mounts or as one types, and a long list opens at its highlighted
  item.
- The input points at the highlighted item from the start and after each letter, not only after an arrow key.
- When your app replaces the rows, the first one is highlighted if the highlighted one is gone.
