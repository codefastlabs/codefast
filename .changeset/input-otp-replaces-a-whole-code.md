---
"@codefast/ui": patch
---

A whole code pasted into `InputOTP` takes the place of the one that is there.

- `onComplete` runs for the new code too, and each time a changed code fills every slot.
- `defaultValue` fills the slots without an error from React.
- A form reset puts the code back to `defaultValue`, or empties the slots.
