---
"@codefast/ui": patch
---

When the browser refuses a form, the focus goes to the control people see. Space then checks a `Checkbox`, a `Switch`, a
radio or a card, and opens a `Select`. Before, it changed only a hidden input, so a box that looked empty was sent as
checked.
