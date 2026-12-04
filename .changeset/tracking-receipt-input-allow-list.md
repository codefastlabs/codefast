---
"@codefast/tracking": patch
---

`isConsentReceiptInput` now rejects a body carrying an unknown key, a server-derived field such as `integrityKey` or
`receiptId`, or a non-string `supersedesReceiptId`, and `buildConsentReceipt` stores only the declared input fields, so
a client can no longer persist a forged integrity key or extra data on a receipt.
