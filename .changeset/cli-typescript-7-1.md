---
"@codefast/cli": minor
---

`audit:props` reads types through the API TypeScript 7.1 ships as `typescript/sync`.

- **Breaking:** the optional `typescript` peer goes from `>=7.0.0` to `>=7.1.0`. If you run `audit:props`, upgrade
  `typescript` to 7.1 or later; no other command loads it.
