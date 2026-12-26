# CLAUDE.md — `@codefast/ui`

Component rules for this package; the repo-wide ones are in the root `CLAUDE.md`. Why each holds:
[DECISIONS.md](DECISIONS.md).

## Props types

Every `*Props` type takes one of three forms → `pnpm cli:audit:props`.

- Own props, or a second base such as a variants type: an interface,
  `interface XxxProps extends ComponentProps<"element">, XxxVariants { … }`; resolve a conflict with `Omit` on the
  losing base.
- A rename that adds nothing: a type alias, `type XxxProps = ComponentProps<typeof Primitive>`, never an empty
  interface.
- A base that is a union or a type parameter: `type` with `&`, plus a one-line `//` naming which.

A prop its library leaves undescribed takes its line from `libraryProps` in `docs/api.json`; where it means something
else on a part, declare it again there with a comment.

## Components

- No inline prop types: name the props type, extend `ComponentProps<"element">` for the host element (or
  `ComponentProps<typeof Component>` when forwarding), and `Omit` whatever the wrapper hard-sets.
- Spread `{...props}` last and merge classes with `cn(base, className)`.
- Take a handler or a `ref` the component also needs out of the props, and compose the two with `composeEventHandlers`
  or `useComposedRefs` from `radix-ui/internal` → `pnpm cli:audit:props`.
- `data-slot` names the component that styles the element and sits before `{...props}`, so a wrapper's slot wins.
- A part that adds behaviour but no styling (an unstyled Radix `Trigger`, `Close`, `Anchor`) stamps its slot with
  `behaviorSlot(slot, props.asChild)` from `#lib/slot`; convert upstream shadcn's literal `data-slot` on every sync.
- Motion a script drives (Embla, `scrollTo`, a frame loop) checks `REDUCED_MOTION_QUERY` from `#lib/media-query` where
  it starts; the stylesheet's reduced motion rule cannot reach it.

## Tailwind

- Classes live inline in `className`, never in a string constant; a repeated set becomes a component, a conditional one
  `cn()` inline.
- CSS effects (gradient, mask, background-size) use arbitrary values (`bg-[radial-gradient(...)]`), not `style` objects.
- Use logical utilities plus `rtl:` overrides, except physical `left-`/`right-`/`border-l`/`slide-in-from-*` classes
  under a `data-[side=…]`, `data-side-left` or `data-side-right` variant, which stay physical (not in `Sidebar`, whose
  `side` is logical) and in `Drawer` under `data-[vaul-drawer-direction=…]` → `pnpm cli:audit:tailwind-rtl`.
