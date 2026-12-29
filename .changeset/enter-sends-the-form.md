---
"@codefast/ui": minor
---

Enter on a box, a radio or a `Slider` sends the form, and a label goes to its `Slider`, as with native fields.

- **Breaking:** Enter on `Checkbox`, on the items and cards of the checkbox and radio groups and on the thumb of a
  `Slider` presses the first submit button of the form. An app that sends the form itself on Enter → call
  `preventDefault()` there.
- **Breaking:** the `id` of a `Slider` with one thumb is on the thumb, which is a `button`. A style or a script for that
  `id` → use a `className` or a `data-` attribute.
- A `Label` with `htmlFor` names the `Slider`, and a press on it focuses the thumb.
