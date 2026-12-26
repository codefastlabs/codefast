---
"@codefast/ui": minor
---

A dialog, sheet, alert dialog or drawer gives the focus back to what opened it, with or without a trigger part.

- **Breaking:** in React Server Components, a server file that renders a `Popover` → one that starts with
  `"use client"`. Add that line, or move the popover to a file that has it.
- Opened by setting `open`, it gives the focus back to the button or field that had it. Opened from a menu item or a
  popover, it gives it to the button of that menu or popover.
- `onCloseAutoFocus` with `event.preventDefault()` still sends it elsewhere, so code that did this by hand keeps working
  and can go.
- A field whose `onFocus` opens a dialog opens it again as it closes. Open it on a click or a key instead.
