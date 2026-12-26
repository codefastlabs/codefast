---
"@codefast/ui": minor
---

`InputNumber` shows the number your app holds, and steps for a screen reader and by the distance of the wheel.

- **Breaking:** when your app does not take a number from `onChange`, the field goes back to `value`. A `value` that
  only sets the start → `defaultValue`.
- **Breaking:** your own handler on a step button runs before the step, not in its place. To stop the step → call
  `event.preventDefault()` in it. A `ref` on `InputNumberField` leaves the wheel and the form reset working.
- **Breaking:** each button of `InputNumberStepper` takes a press 24px tall, past the edge of the field, so
  `InputNumber` does not clip its content. Your own child with a background in a corner → add `rounded-e-[inherit]`.
- One notch of the wheel is one step, as is the same distance on a trackpad. A number typed before the page is ready is
  kept.
