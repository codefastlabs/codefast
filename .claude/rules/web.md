---
paths:
  - "apps/web/**"
---

# Web app (`@apps/web`)

Rules in [apps/web/CLAUDE.md](../../apps/web/CLAUDE.md) and [apps/web/README.md](../../apps/web/README.md) apply here.

## TanStack Start verification (verify, don't recall)

Before writing or reviewing `createServerFn`, `createMiddleware`, `createStart`, server routes, loaders or request
access:

1. Read `https://tanstack.com/start/latest/llms.txt` and fetch the `.md` pages it lists; the HTML docs are an empty SPA
   shell to a fetch.
2. Confirm the installed shape under `node_modules/.pnpm/@tanstack+*/` — here `createServerFn().validator()`, and
   `getRequestHeader`/`getRequest`/`setResponseHeader` from `@tanstack/react-start/server`.
3. Verify with the production build, `pnpm --filter @apps/web build`: only it denies a client-reachable import of
   `**/*.server.*` and prerenders, running route loaders at build time (dev renders every request and hides both).

- An HTTP endpoint is a server route (`createFileRoute(path)({ server: { handlers } })`).
- Before diagnosing an SSR, hydration or route-loader issue by patching symptoms, trace the server/client boundary and
  cache lifecycle first.
