---
"@codefast/ui": patch
---

Forms show an error on more controls, and tell it to a screen reader.

- `aria-invalid` on `ToggleGroup`, `Toggle` or `InputNumber` draws the control in the destructive color.
- A checked, invalid `Radio` keeps its fill.
- The item that a refused form points at shows its focus ring.
- `FormDescription` and `FormMessage` with an `id` of their own describe the control.
