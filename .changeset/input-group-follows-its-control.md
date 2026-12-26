---
"@codefast/ui": patch
---

An `InputGroup` looks disabled only when its control is, not when a button in it is.

- A control of your own needs `data-slot="input-group-control"` for that, as for the focus ring.
- A link, a select or a label in an `InputGroupAddon` keeps the press and the focus.
- A press in a popover opened from an addon leaves it open.
