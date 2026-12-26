---
"@codefast/ui": patch
---

`inset={false}` on a menu part and `data-invalid={false}` on a `Label` look the same as leaving them out.

- The preset's `data-inset:`, `data-invalid:`, `data-placeholder:` and `data-autoscrolling:` variants skip an attribute
  that is `false`, in your own classes too.
