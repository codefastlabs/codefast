---
"@codefast/ui": patch
---

Fix `Sidebar`, `CommandDialog` and `ToggleGroup`.

- Under right to left, a docked `Sidebar` sits on the edge its space and phone sheet use: `side="left"` is the right
  edge. Drop any `side` swapped by hand.
- A closed `CommandDialog` no longer leaves its title and description in the page.
- `ToggleGroup` keeps its `spacing` when given a `style`.
