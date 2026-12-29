---
"@codefast/ui": minor
---

`Toaster` follows the class `dark`, whoever sets it, and needs no `AppearanceProvider`.

- **Breaking:** `@codefast/theme` is no peer dependency any more, so npm does not install it along with this package. An
  app that imports it → `npm install @codefast/theme`.
- An app that has a dark mode of its own, such as `next-themes`, can take the provider out again.
