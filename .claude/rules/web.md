---
paths:
  - "apps/**"
  - "internal/docs-shell/**"
---

# TanStack Start apps (`apps/*`)

Every app is TanStack Start: `@apps/web` (codefastlabs.com) and the package docs sites `@apps/cli`, `@apps/di`,
`@apps/di-testing`, `@apps/hub`, `@apps/theme`, `@apps/tracking`, `@apps/tv`, `@apps/typescript-config` and `@apps/ui`,
which build on `@internal/docs-shell`. In `apps/web`, [apps/web/CLAUDE.md](../../apps/web/CLAUDE.md) and
[apps/web/README.md](../../apps/web/README.md) apply too; a docs site follows
[internal/docs-shell/DECISIONS.md](../../internal/docs-shell/DECISIONS.md).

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
