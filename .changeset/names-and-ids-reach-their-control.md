---
"@codefast/ui": minor
---

A name and an `id` reach the control they are for.

- **Breaking:** `Field` has the `group` role only with an `aria-label` or `aria-labelledby`, so the text of a card names
  its control in Chrome too. A style or a test that looks for `[role=group]` looks for `[data-slot=field]` instead.
- A press on `FormLabel` reaches a control that has an `id` of its own.
- `PopoverTitle` and `PopoverDescription` keep naming and describing the popover when you give them an `id`.
- `ProgressCircle` takes `role="meter"`, for a level such as how full a disk is.
