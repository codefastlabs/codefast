---
"@codefast/ui": minor
---

`InputNumber` keeps the focus at a bound, and lets a finger scroll the page from its buttons.

- **Breaking:** a step button with nothing to do, at its bound or in a read-only field, has `aria-disabled` and not
  `disabled`. A style of your own with `disabled:` → `aria-disabled:`.
- **Breaking:** a form reset leaves the number of an app that passes `value`, and does not call `onChange`. To reset it
  → set it in the form's `onReset`.
- A finger steps with a tap or by resting on a button.
- `InputNumber` takes `style`, `ref` and the other props of a `div`.
