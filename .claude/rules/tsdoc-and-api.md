---
paths:
  - "packages/*/src/**"
---

# Comments (TSDoc) and API naming

Package source rules enforced by `pnpm cli:audit:comments`, `pnpm cli:audit:since-versions`,
`pnpm cli:audit:di-display-names`, and `pnpm cli:audit:props`.

## Comments (TSDoc)

- Three lines at most: state the why, never restate the what or the types; a longer argument belongs in the package's
  `ARCHITECTURE.md` or the PR.
- No numbers (benchmark figures, percentages, byte counts) and no history (`used to`, `previously`) in a source comment.
- A source comment never points at a document (`see ARCHITECTURE.md`, a section number); it states the invariant.
- Every export in `packages/*/src`, and every method of one, has a doc comment whose summary is a third-person fragment
  ending in a period (`Creates a …`), or a noun phrase for a non-function — never an imperative.
  `pnpm --filter @internal/docs-shell test:integration` fails on a public method without a comment.
- Say **appearance** for the user's preference (Light/Dark/Auto) and **color scheme** for the resolved value, not
  "theme".
- TSDoc is parsed: put code-ish text and a loose `@`, `{`, `}` or `>` in backticks, never backslash-escaped, and never
  wrap a code span across lines; a `{@link}` must keep resolving.
- Block tags only where they add what the type cannot (`@remarks`, `@example`, `@deprecated`, `@see`, `@throws`,
  `@defaultValue`); never hand-write or remove `@since`, which the release stamps as the last tag.
- A section divider is one line, `// ── Title ─…─` ending at column 120, used only where a file renders several members
  of one family, titled with a noun phrase (`Component: X`, `Props`, `Helpers`).
- No commented-out code; a `TODO`/`FIXME` states why or links an issue.
- `pnpm cli:audit:comments` checks TSDoc grammar, `{type}` payloads, `@param` all-or-none, document pointers and divider
  shape (`--fix` repads dividers); `pnpm cli:audit:since-versions` checks every `@since`.

## API naming

- No `I`/`T` prefix and no `Impl` suffix (`Container`, `DefaultContainer`); a type parameter is named for what it holds
  (`Value`, `Deps`, `Result`), not `T`.
- A display name is `<namespace>:<Name>` — PascalCase for a `token()` or module, camelCase for a `tag()` key →
  `pnpm cli:audit:di-display-names`.
- Name by role and never lie (`options` for a hard criterion, `renderX` for a render function); no filler suffix such as
  `Type`.
- Properties and types are nouns; side-effecting functions are imperative verbs; handlers are `onX`.
- Booleans read as assertions (`isTrackingAllowed`) or as option-bag instructions (`trackPageViews`).
- Hooks take `XxxOptions` and return `XxxResult`; `Props` is for components only.
- A weak type carries its unit or role in the name (`sizeInPixels`, `retryDelayMs`).
- Precedent beats these rules: names locked by JS, React, Radix or an upstream contract stay verbatim (`opts` on
  Carousel, `tv`/`twMerge`, `create*`, `use*`).
- A `*Props` type takes one of three forms ([packages/ui/DECISIONS.md](../../packages/ui/DECISIONS.md)) →
  `pnpm cli:audit:props`.
- After a mass rename, check for a local it now shadows.
