---
"@codefast/ui": minor
---

- **Breaking:** the package needs React 19.2 or later. `Sidebar` and `Command` call `useEffectEvent`, which React has
  from that release on, so with 19.0 or 19.1 they did not work. Update `react` and `react-dom`; the rest of your app
  needs no change for it.
