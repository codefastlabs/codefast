---
"@codefast/di": minor
---

A load that fails, or an unload whose hook throws, leaves no module half loaded.

- **Breaking:** a load binds everything as it ends, and nothing when a setup throws. Before, each binding was there at
  once, and a failed load kept the modules before the failing one and lost what that had replaced. Load a module whose
  bindings a setup reads, or that the app can do without, in its own call.
- **Breaking:** `loadAsync()` and `unloadAsync()` wait for a module another call is loading, and the load fails with it,
  where they went on without it. A setup that awaits a load or an unload that needs its own module now never ends:
  `import()` what it needs.
- An import that fails early rejects the load instead of ending the process.
- `unload()` and `unbindAll()` finish when a hook throws, and take out modules that are loading or import each other.
