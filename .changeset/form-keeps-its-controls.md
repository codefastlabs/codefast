---
"@codefast/ui": minor
---

A control in a `Form` keeps its focus ring, has a name and shows its error.

- **Breaking:** `data-slot="form-control"` → the control's own slot, such as `data-slot="input"`; update any selector on
  it.
- `InputPassword`, `InputSearch`, `InputGroupInput` and `InputGroupTextarea` show their focus ring in a `FormControl`.
- `FormLabel` names a `RadioGroup`, `RadioCards`, `CheckboxGroup`, `CheckboxCards`, `ToggleGroup` or `Slider`.
- `aria-invalid` on `InputOTP`, `Slider`, or the root of radios or checkboxes shows on each slot, thumb or item.
