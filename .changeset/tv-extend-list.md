---
"@codefast/tv": minor
---

`extend` takes a list of variant functions, as in `tailwind-variants`: `tv({ extend: [button, focusRing] })`.

- They join from first to last, then the configuration itself; props and slots of every one are typed.
- The overload with `extend` now has three type parameters, starting with what it extends. Only a call that writes them
  out changes.
