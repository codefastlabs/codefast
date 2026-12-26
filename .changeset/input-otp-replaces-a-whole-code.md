---
"@codefast/ui": patch
---

A whole code pasted into `InputOTP` takes the place of the one that is there.

- `onChange` gets the new code; `onComplete` still runs only if the last slot was empty.
- `defaultValue` fills the slots without an error from React.
- A form reset puts the code back to `defaultValue`, or empties the slots.
