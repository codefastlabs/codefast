---
"@codefast/ui": minor
---

`InputNumber` takes a `name`, and its form then gets the number, such as `1249.5` for `$1,249.50`. A press on a step
button with the mouse leaves the focus in the field. A step button in a disabled `fieldset` no longer steps.

- **Breaking:** the step buttons are no stop of the Tab key, since the arrow keys do the same in the field. For a stop
  on each → use `InputNumberDecrement` and `InputNumberIncrement` with `tabIndex={0}`.
