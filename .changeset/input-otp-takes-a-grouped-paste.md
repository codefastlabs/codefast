---
"@codefast/ui": minor
---

A pasted `123-456` or `123 456` fills the six slots of an `InputOTP`, instead of losing its last digit.

- **Breaking:** a paste drops spaces and dashes, before your `onPaste` runs. For a code that has them, pass
  `pasteTransformer={(text) => text}`.
- A class on `InputOTPSeparator` adds to its own classes, instead of replacing them.
- The editor says what `maxLength`, `value`, `onChange`, `onComplete`, `pattern` and `pasteTransformer` do.
