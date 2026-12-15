---
"@codefast/ui": patch
---

A `ToggleGroup` with `type="single"` now behaves as the radio group it announces: an arrow key that moves focus also
checks the item it lands on and calls `onValueChange`. `type="multiple"` keeps moving focus only.
