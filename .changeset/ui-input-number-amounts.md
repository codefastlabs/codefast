---
"@codefast/ui": patch
---

`InputNumber` keeps an amount until someone changes it, in every locale.

- Leaving a field untouched changes nothing, and any part of its text can be typed again.
- A step keeps the decimals: `$9.99` goes to `$10.99`.
- Only the main mouse button steps, and only a vertical wheel move.
- `prefix`, `suffix` and the spinner have padding, so drop your own.
