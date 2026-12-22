---
"@codefast/ui": patch
---

Fix form control behaviour.

- `FormControl` is described only by what is on screen, and `FormMessage` errors are announced.
- `ToggleGroup` applies `orientation` to the arrow keys.
- `InputOTPSlot` shows the placeholder.
- Clearing `InputSearch` focuses the input.
- `Calendar` without a `locale` renders the same on server and client; a `Slider` without a value draws one thumb.
