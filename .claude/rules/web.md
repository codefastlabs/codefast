---
paths:
  - "apps/**"
  - "internal/docs-shell/**"
---

# TanStack Start apps (`apps/*`)

Every app is a docs site on TanStack Start: the hub, `@apps/hub` (codefastlabs.com), and one site per published package.
They build on `@internal/docs-shell`: [its architecture](../../internal/docs-shell/ARCHITECTURE.md) says how they work,
and [its decisions](../../internal/docs-shell/DECISIONS.md) why.

## What runs where

- Every page is prerendered: its HTML is shared by all visitors. A route `loader` runs at build time, and in the browser
  when a link opens the page; on a server only for an address that no page has.
- Per-visitor data, such as the region's consent default, comes from a client call to a server function
  (`apps/hub/src/resolve-initial-consent.ts`); a loader would bake one visitor's value into the page for everyone.
- The client may not import a `*.server.*` module, so a `createServerFn` module the client calls never takes that name.
- A route's `beforeLoad` re-runs on the client, and a request middleware's context never reaches it.

## TanStack Start verification (verify, don't recall)

Before writing or reviewing `createServerFn`, `createMiddleware`, `createStart`, server routes, loaders or request
access:

1. Read `https://tanstack.com/start/latest/llms.txt` and fetch the `.md` pages it lists; the HTML docs are an empty SPA
   shell to a fetch.
2. Confirm the installed shape under `node_modules/.pnpm/@tanstack+*/` — here `createServerFn().validator()`, and
   `getRequestHeader`/`getRequest`/`setResponseHeader` from `@tanstack/react-start/server`.
3. Verify with the app's production build, `pnpm --filter @apps/<app> build`: only it denies a client-reachable import
   of `**/*.server.*` and prerenders, running route loaders at build time (dev renders every request and hides both).

- An HTTP endpoint is a server route (`createFileRoute(path)({ server: { handlers } })`).
- Before diagnosing an SSR, hydration or route-loader issue by patching symptoms, trace the server/client boundary and
  cache lifecycle first.
