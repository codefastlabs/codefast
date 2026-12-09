---
"@codefast/theme": minor
---

`AppearanceProvider` keeps one context value for its life, so a change re-renders only the components that call
`useAppearance`, and a lazily hydrated boundary beneath it keeps its server HTML.

- `useAppearance` hydrates with what the server rendered, then moves to the visitor's preference, so
  preference-dependent markup no longer fails hydration and needs no mounted flag.
- Appearance changes apply synchronously instead of as transitions.
- **Breaking:** `AppearanceContext` now carries an `AppearanceStore` (`subscribe`, `getSnapshot`, `getServerSnapshot`)
  instead of the state; a custom provider or test passes a store. `AppearanceContextValue` is renamed `AppearanceState`.
