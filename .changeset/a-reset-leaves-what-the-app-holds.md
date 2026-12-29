---
"@codefast/ui": minor
---

A form reset leaves what the app holds.

- **Breaking:** in every control, a form reset leaves a value that the app passes as `checked` or `value`, and calls no
  handler. To reset it → set it in the form's `onReset`.
- An app that prevents the reset in `onReset` keeps every value.
- A `CheckboxGroup` goes back to the `defaultValue` that it has by then.
- A finger closes a menu or a `Select` as it is lifted beside it, not as it comes down.
- The package takes `radix-ui` 1.10.1.
