---
"@codefast/ui": patch
---

A `ToggleGroup` with `type="single"` now behaves as the radio group it announces: an arrow key, Home, End, PageUp or
PageDown that moves focus also checks the item it lands on and calls `onValueChange`, and only the checked item is a tab
stop, from the first render on. `type="multiple"` keeps moving focus only.
