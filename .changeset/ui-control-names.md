---
"@codefast/ui": minor
---

Form controls take their name from their label.

- **Breaking:** `CheckboxGroupItem`, `CheckboxCardsItem` and `InputOTP` no longer set a default `aria-label`, which
  overrode a `Label`; give an unlabelled one an `aria-label`.
- A single-thumb `Slider` passes `aria-label`, `aria-labelledby` and `aria-describedby` to its thumb.
- `ProgressCircle` accepts `aria-label` and `aria-labelledby`.
