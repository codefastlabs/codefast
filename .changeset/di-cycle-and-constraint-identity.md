---
"@codefast/di": minor
---

A constructor that resolves its own class back through the container now throws `CircularDependencyError` on every
resolve, sync or async.

**Breaking:** `whenParentIs`, `whenNoParentIs`, `whenAnyAncestorIs`, `whenNoAncestorIs`, `whenParentNamed` and
`whenAnyAncestorNamed` match tokens by identity, not display name, so two tokens with the same name no longer satisfy
each other's constraints. `ResolutionFrame` gains `token`: a custom predicate comparing `tokenName` should compare
`token` instead. `ConstraintRequirement.tokenName` becomes `token`.
