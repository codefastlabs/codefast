# CLAUDE.md — `@apps/web`

Rules for the codefastlabs.com app; the repo-wide ones are in the root `CLAUDE.md`, and the site itself is described in
[README.md](README.md).

## Deployment facts

- Pages ship to Vercel prerendered or ISR-cached, so the served HTML is shared by every visitor and a route `loader`
  runs at build or regeneration time, not per request.
- Per-visitor data (the region's consent default) comes from a client call to a server function, where Vercel's geo
  header is present — `src/features/tracking/lib/resolve-visitor-consent.ts`; an SSR loader would bake one visitor's
  value into the cache for everyone.
- The client may not import a `*.server.*` module, so a `createServerFn` module the client calls never takes that name.
- A route's `beforeLoad` re-runs on the client, and a request middleware's context never reaches it.
- Check Start changes with `pnpm --filter @apps/web build`: dev renders every request and hides both facts above.
- Browser storage names follow `codefast-ui-<content>` ([README.md](README.md#browser-storage-naming)).

## Components

- One component per file under `src/components/**`, kebab-case; icon sets and `registry/` `*.example.tsx` / `demo.tsx`
  are the exceptions.
- Props types take the three forms in [packages/ui/CLAUDE.md](../../packages/ui/CLAUDE.md#props-types) →
  `pnpm cli:audit:props`; never an inline prop type.
- Extend `ComponentProps<"element">` for the host element, spread `{...props}` last, merge classes with
  `cn(base, className)`, and `Omit` any attribute the wrapper hard-sets; a handler or a `ref` it sets and a caller can
  pass too → `pnpm cli:audit:props`.
- Classes stay inline in `className`, never in a string constant; a repeated set becomes a component.
- `data-slot` names the component that styles the element, set before `{...props}`; a behaviour-only part stamps it
  through `behaviorSlot` ([packages/ui/CLAUDE.md](../../packages/ui/CLAUDE.md)).
