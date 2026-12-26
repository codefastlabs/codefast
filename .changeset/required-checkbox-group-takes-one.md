---
"@codefast/ui": minor
---

A `required` `CheckboxGroup` or `CheckboxCards` holds its form back until one item is checked, not until all are.

- **Breaking:** `onValueChange` `(value?: Array<string>) => void` → `(value: Array<string>) => void`. Your handlers
  still fit, and a plain `useState` setter does too; code that calls it with no argument must pass `[]`.
- To ask for every item, set `required` on each one.
- A form reset puts the group back to the value it started with.
