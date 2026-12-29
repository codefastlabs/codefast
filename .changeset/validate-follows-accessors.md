---
"@codefast/di": minor
---

`validate` and `generateDependencyGraph` follow a class's `@inject` accessors as well as its constructor.

- **Breaking:** `validate` fails for a singleton whose accessor asks for something nothing binds, closes a cycle, or
  takes a scoped or transient service. Bind what is missing, break the cycle, or give both the same scope.
- The graph has an edge for each accessor, labelled with its name.
- `MissingScopeContextError` names both causes: a resolve from the root, and a singleton that the root owns.
