---
"@codefast/ui": minor
---

`InputNumber` takes a number typed the way of another language: in an `en-US` field `1,5` is 1.5, not 15, and
`1.500.000` is 1,500,000. `1,500` stays 1,500. With a `min` below zero, a phone shows a keyboard with a minus sign.

- **Breaking:** the field shows every decimal when `formatOptions` sets no limit, so 0.125 is 12.5% and not 13%. For
  fewer → set `maximumFractionDigits`.
- **Breaking:** `onChange` gets a typed number rounded to the decimals that the format allows, so 10.005 typed in
  dollars is 10.01. An app that needs more → set `maximumFractionDigits`.
