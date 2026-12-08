# @codefast/tracking

Consent-gated, type-safe event tracking for TanStack Start apps that ship to a CDN-cached (ISR) deployment.

[![npm version](https://img.shields.io/npm/v/@codefast/tracking)](https://www.npmjs.com/package/@codefast/tracking)
[![license](https://img.shields.io/npm/l/@codefast/tracking)](./LICENSE)

## Overview

`@codefast/tracking` is consent-gated, type-safe event tracking for TanStack Start apps deployed to a CDN cache (ISR).
You define your events over a Standard Schema catalog, and `track()` infers each event's name and properties, validates
them at runtime, and forwards them to your destinations — but only when consent allows. It exists because cached HTML is
shared across visitors and cannot know a visitor's region, while tracking still has to wait for a lawful basis in that
region ([charter](./DECISIONS.md#charter)).

- **One catalog, typed end to end.** Events are defined over any [Standard Schema](https://standardschema.dev) library
  (zod, `zod/mini`, valibot, …), so the client bundle pays only for the schema library the app already ships.
- **One consent config, every surface.** The React hooks, the tracker gate and the pre-hydration Google tag bootstrap
  all take the same `ConsentConfig`, so nothing drifts.
- **ISR-safe.** Shared HTML bakes the strictest consent default; the region-correct default arrives per visitor over a
  private server-function lane.
- **Per-category, per-destination consent.** Consent is `{ ads, analytics }`; each destination is gated on its own
  purpose, and Global Privacy Control is honored as an ads opt-out.
- **Destinations own their transport.** `track()` is fire-and-forget, and a failing destination never breaks the
  interaction.

## Installation

```bash
pnpm add @codefast/tracking
```

`@codefast/tracking` requires Node.js 24.15 or later on the server, a browser within the
[support policy](../../SUPPORT.md#browsers), and a TypeScript release
[that policy supports](../../SUPPORT.md#typescript) for its types. Its one runtime dependency is
`@standard-schema/spec`. Every peer is optional, needed only by the surface that uses it: `react` and `react-dom` (19 or
later) for the `react/*` subpaths, `@tanstack/react-start` (1.168 or later) for `adapters/tanstack-start`, and
`@vercel/analytics` for `destinations/vercel-analytics`.

The package is published on 0.x and versioned on its own track: breaking changes ship as minor versions, so pin the
minor version when you need stability.

## Quick start

Three modules: the consent contract, the live consent runtime derived from it, and the catalog plus tracker.

```ts
// consent.ts — the one consent contract every surface shares
import { defineConsentConfig } from "@codefast/tracking";

export const consentConfig = defineConsentConfig({
  policyVersion: "2026-01", // bump to re-prompt everyone
  requestedCategories: ["analytics"],
  storageKey: "my-app-consent",
});
```

```ts
// consent-runtime.ts — live client instances derived from the config
import { createConsentRuntime } from "@codefast/tracking/client/consent-runtime";

import { consentConfig } from "./consent";
import { resolveVisitorConsent } from "./resolve-visitor-consent"; // server function, see "The ISR lane"

export const consentRuntime = createConsentRuntime({
  config: consentConfig,
  initialConsentSessionStorageKey: "my-app-initial-consent",
  resolveInitialConsent: () => resolveVisitorConsent(),
});
```

```ts
// tracking.ts — catalog + tracker
import { defineEventCatalog } from "@codefast/tracking";
import { createClientTracker } from "@codefast/tracking/client/create-client-tracker";
import { createGoogleAnalyticsDestination } from "@codefast/tracking/destinations/google-analytics";
import { createVercelAnalyticsDestination } from "@codefast/tracking/destinations/vercel-analytics";
import * as z from "zod/mini";

import { consentRuntime } from "./consent-runtime";

export const catalog = defineEventCatalog({
  copy_code: { schema: z.object({ name: z.string() }) },
});

export const tracker = createClientTracker({
  anonymousId: () => "...", // see "Durable anonymous id"
  catalog,
  destinations: [
    // Vercel is cookieless and receives no identifier, so it may keep counting before consent.
    createVercelAnalyticsDestination({ consentRequirement: "exempt" }),
    createGoogleAnalyticsDestination(),
  ],
  getConsent: consentRuntime.getEffectiveConsent,
});

tracker.track("copy_code", { name: "button" }); // typed + runtime-validated
```

`anonymousId` is a callback the tracker calls per allowed event, so the id is minted only once an event may send.
`getConsent` is read before every event and checked against each destination on its own, so an analytics grant never
opens an ad platform; a destination its consent does not permit receives nothing unless it is
`consentRequirement: "exempt"`. Pass `isExemptionAllowed` to withhold even the exempt lane per region, and
`onDeliveryError` to meter a destination that throws or rejects. The full pipeline is in
[spec-tracker](./spec/spec-tracker.md).

The package ships no events and no schema library. `track()` hands destinations the schema's parsed output, so unknown
keys are stripped; a validation failure throws at the call site, and asynchronous schemas are rejected
([event model](./spec/spec-event-model.md)).

## Subpaths

The root `@codefast/tracking` is the **client entry**: the isomorphic core plus the browser surface — tracker, consent
runtime, React bindings, and the Google Analytics, Meta, TikTok and Microsoft UET destinations. Server lanes are never
re-exported from it. Every module is also its own subpath; [`package.json`](./package.json) `exports` is the full list.

| Subpath                                            | Lane        | Modules                                                                                                                                                                                                                                                                     |
| -------------------------------------------------- | ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@codefast/tracking/core/*`                        | isomorphic  | `consent`, `consent-config`, `consent-receipt`, `cookie`, `destination`, `event-catalog`, `event-id`, `tracked-event`                                                                                                                                                       |
| `@codefast/tracking/client/*`                      | client      | `ad-framework-consent`, `browser-cookie`, `consent-runtime`, `consent-storage`, `consent-withdrawal`, `cookie-anonymous-id`, `cookie-consent-storage`, `create-client-tracker`, `effective-consent-reader`, `gpc`, `initial-consent-store`, `server-persisted-anonymous-id` |
| `@codefast/tracking/react/*`                       | client      | `consent-banner`, `gtag-consent-bootstrap`, `use-consent`, `use-google-consent-sync`, `use-initial-consent`                                                                                                                                                                 |
| `@codefast/tracking/destinations/*`                | client      | `ad-consent`, `google-analytics`, `google-consent`, `meta`, `microsoft-uet`, `shared`, `tiktok`                                                                                                                                                                             |
| `@codefast/tracking/destinations/vercel-analytics` | client      | Off the root, so the `@vercel/analytics` peer is only pulled in when used                                                                                                                                                                                                   |
| `@codefast/tracking/server/*`                      | server-only | `anonymous-id-cookie`, `consent-receipt`, `consent-receipt-store`, `initial-consent`, `measurement-protocol`, `region`, `user-deletion`                                                                                                                                     |
| `@codefast/tracking/adapters/tanstack-start`       | server-only | Request/response glue over `@tanstack/react-start/server`                                                                                                                                                                                                                   |
| `@codefast/tracking/tooling/import-protection`     | build       | `SERVER_ONLY_SUBPATHS`, the deny-list for client bundles                                                                                                                                                                                                                    |
| `@codefast/tracking/css/consent.css`               | client      | Optional plain-CSS theme for the consent banner                                                                                                                                                                                                                             |

Server code imports the core it needs from `@codefast/tracking/core/*`, never from the client root. There is no
server-side tracker; the server half is consent resolution, cookie persistence, consent receipts, and the GA4
Measurement Protocol and user-deletion calls.

## Consent

Consent is `{ ads, analytics }`. The region resolves the mode — opt-in or opt-out — and a Global Privacy Control signal
denies `ads` without touching `analytics`. A stored decision saved under another `policyVersion` re-prompts. The rules
are in [spec-consent](./spec/spec-consent.md).

```tsx
import { useConsent } from "@codefast/tracking/react/use-consent";
import { useInitialConsent } from "@codefast/tracking/react/use-initial-consent";

import { consentConfig } from "./consent";
import { consentRuntime } from "./consent-runtime";

export function useAppConsent() {
  // Strictest default until the server lane answers — see "The ISR lane".
  const { initialConsent, isResolved } = useInitialConsent(consentRuntime.initialConsentStore);
  const consent = useConsent({
    config: consentConfig,
    mode: initialConsent.mode,
    storage: consentRuntime.storage, // one shared instance — must be a stable reference
  });

  return { consent, isResolved };
}
```

- `useConsent` returns `decision`, `effectiveConsent`, `isAnalyticsAllowed`, `isPromptNeeded`, and the
  `grantAll`/`denyAll`/`saveDecision` actions; a decision saved in another tab syncs. Pass `onDecision` to react to a
  saved choice.
- `ConsentBanner` is headless and composable (`ConsentBannerTitle`, `ConsentBannerActions`, `ConsentBannerAccept`,
  `ConsentBannerPreferences`, `ConsentBannerCategory`, …). It takes the `useConsent` result, renders nothing unless a
  prompt is needed, and flips `data-state` between `prompt` and `preferences`. Style its `data-slot` attributes or
  import `@codefast/tracking/css/consent.css`.
- `ConsentToggle` is the always-visible control opt-out regions need. By default it flips only `ads`; pass
  `toggledCategories={["analytics"]}` (or both) for a broader opt-out.
- `createConsentWithdrawalHandler({ clearAnonymousId?, clearGoogleAnalyticsCookies? })` returns an `onDecision` handler
  that clears first-party identifiers when analytics is denied. Call `tracker.erase(id)` on withdrawal as well, so each
  destination's `onErasure` clears its cookies and stops sending
  ([data-subject rights](./spec/spec-data-subject-rights.md)).

### Sharing the decision across subdomains

`createConsentRuntime` stores the record in `localStorage` under `storageKey` unless you pass `storage`. To share one
decision across every subdomain of a site, pass a cookie storage, and set `maxDecisionAgeDays` so an old decision is
asked again ([spec-consent](./spec/spec-consent.md#the-consent-record-and-storage)):

```ts
import { createConsentRuntime } from "@codefast/tracking/client/consent-runtime";
import { createCookieConsentStorage } from "@codefast/tracking/client/cookie-consent-storage";

export const consentRuntime = createConsentRuntime({
  config: { ...consentConfig, maxDecisionAgeDays: 180 },
  resolveInitialConsent: () => resolveVisitorConsent(),
  storage: createCookieConsentStorage({
    cookieName: "my-app-consent",
    domain: "example.com", // host-only on any other host, e.g. preview deployments
    legacyLocalStorageKey: consentConfig.storageKey, // read while visitors migrate
    maxAgeDays: 180,
  }),
});
```

`parseConsentCookieValue` and `encodeConsentCookieValue` read and write the same cookie value on a server. The
`GtagConsentBootstrap` reads only `localStorage`, so a site that keeps the record in a cookie loads gtag.js once
analytics is granted instead of mounting it.

## The ISR lane

CDN-cached HTML is shared across visitors, so no render may read geo. Bake `STRICTEST_INITIAL_CONSENT` into the shared
render (and into `GtagConsentBootstrap`), then resolve the region-correct default per visitor after hydration.

```ts
// initial-consent-from-request.server.ts — server-only module
import { resolveInitialConsentFromRequest } from "@codefast/tracking/adapters/tanstack-start";

import { consentConfig } from "./consent";

export function initialConsentFromRequest() {
  return resolveInitialConsentFromRequest({ requestedCategories: consentConfig.requestedCategories });
}
```

```ts
// resolve-visitor-consent.ts — the server function the client calls
import { createServerFn } from "@tanstack/react-start";

import { initialConsentFromRequest } from "./initial-consent-from-request.server";

export const resolveVisitorConsent = createServerFn({ method: "GET" }).handler(() => initialConsentFromRequest());
```

`resolveInitialConsentFromRequest` reads the country header (`x-vercel-ip-country` by default; override with
`countryHeaderName`) and `sec-gpc`, stamps `cache-control: private, no-store`, and fails closed to the strictest default
when the header is missing.

`createConsentRuntime` owns the client half: the strictest default until the server answers, one in-flight request, a
per-session cache under `initialConsentSessionStorageKey`, and a fail-closed but retryable error path
([spec-server-lane](./spec/spec-server-lane.md)). Call `consentRuntime.ensureInitialConsentResolved()` at router
creation (window-guarded) so the round trip overlaps hydration, then read the result with
`useInitialConsent(consentRuntime.initialConsentStore)`: `initialConsent.mode` feeds `useConsent`, and `isResolved`
gates region-dependent UI so an opt-in banner never flashes at an opt-out visitor.

## Durable anonymous id

The client mints, the server persists. `createServerPersistedAnonymousId` mints a UUID cookie lazily and asks the server
to re-issue it via `Set-Cookie`, so the id outlives the cap browsers put on script-written cookies
([spec-identity](./spec/spec-identity.md)). The server half is one line per endpoint.

```ts
// anonymous-id.ts
import {
  clearAnonymousIdResponseCookie,
  setAnonymousIdResponseCookie,
} from "@codefast/tracking/adapters/tanstack-start";
import { createServerFn } from "@tanstack/react-start";

export const ANONYMOUS_ID_COOKIE_NAME = "my-app-anon-id";

export const persistAnonymousIdCookie = createServerFn({ method: "POST" })
  .validator((data: { id: string }) => data)
  .handler(({ data }) => {
    setAnonymousIdResponseCookie({ cookieName: ANONYMOUS_ID_COOKIE_NAME, id: data.id });
  });

export const clearAnonymousIdCookie = createServerFn({ method: "POST" }).handler(() => {
  clearAnonymousIdResponseCookie(ANONYMOUS_ID_COOKIE_NAME);
});
```

```ts
import { createServerPersistedAnonymousId } from "@codefast/tracking/client/server-persisted-anonymous-id";

import { ANONYMOUS_ID_COOKIE_NAME, clearAnonymousIdCookie, persistAnonymousIdCookie } from "./anonymous-id";

export const anonymousId = createServerPersistedAnonymousId({
  clearOnServer: () => clearAnonymousIdCookie(),
  cookieName: ANONYMOUS_ID_COOKIE_NAME,
  persist: (id) => persistAnonymousIdCookie({ data: { id } }),
});

// createClientTracker({ anonymousId: anonymousId.getOrCreate, ... })
```

`setAnonymousIdResponseCookie` throws unless the id is exactly UUID-shaped, so a public server function can never echo
attacker input into a response header. Wire `anonymousId.clear` into `createConsentWithdrawalHandler` so a withdrawal
expires the cookie on both sides; `anonymousId.current()` reads the id without minting one.

## Google tag

`GtagConsentBootstrap` renders the pre-hydration inline script for Advanced Consent Mode: it applies the Consent Mode v2
`default` signal (a stored decision wins over the baked `defaultConsent`), then always loads gtag.js
([why](./DECISIONS.md#the-google-tag-loads-under-advanced-consent-mode)).

```tsx
import { STRICTEST_INITIAL_CONSENT } from "@codefast/tracking";
import { GtagConsentBootstrap } from "@codefast/tracking/react/gtag-consent-bootstrap";

import { consentConfig } from "./consent";

export function GoogleTag() {
  return (
    <GtagConsentBootstrap
      config={consentConfig}
      defaultConsent={STRICTEST_INITIAL_CONSENT.defaultConsent}
      gaMeasurementId="G-XXXXXXX"
    />
  );
}
```

Optional props are `dataLayerName`, `debugMode`, and a CSP `nonce` stamped on both the host script and the injected tag.
Page views are gtag's own job; `createGoogleAnalyticsDestination` only forwards catalog events. Runtime decision changes
go through `useGoogleConsentSync(consent)`, or `updateGoogleConsent` directly.

## Advertising

The Meta, TikTok and Microsoft UET destinations (`createMetaDestination`, `createTiktokDestination`,
`createMicrosoftUetDestination`) map the decision to each platform's consent levers and hand the payload to a
`transport` you supply; pixel ids and credentials stay yours. They send only on an `ads` grant. Under a US opt-out,
Limited Data Use may stand in for it: pass
`isLimitedDataUseAllowed: () => consentRuntime.initialConsentStore.getSnapshot().initialConsent.mode === "opt-out"`.
Leave it off and the destination is withheld whenever `ads` is denied, the only lawful default under opt-in. Sites that
serve programmatic ads run a certified CMP; `reconcileAdFrameworkConsent` reconciles its signal with the native
decision, and `hasTcfApi`/`hasGppApi` detect one ([spec-advertising](./spec/spec-advertising.md)).

## Consent receipts

`recordConsentReceiptFromRequest` (from `adapters/tanstack-start`) records a server-side receipt of each decision: it
rejects a client-supplied IP, coarsens the connection IP, appends to a `ReceiptStore`, optionally signs the receipt, and
answers `no-store`. `createInMemoryReceiptStore` is for development; `createDurableReceiptStore` wraps the backend you
supply ([spec-consent-receipts](./spec/spec-consent-receipts.md)).

The `server/` lane also builds GA4 calls you authorize yourself: `sendMeasurementProtocolEvents` for a server-owned
event, and `buildGa4UserDeletionRequest` / `submitGa4UserDeletion` for a deletion request.

## Keeping server-only subpaths out of client bundles

`server/*` and `adapters/*` must never enter a client bundle. Spread the package's own deny-list into TanStack Start's
import protection, so the list versions with the package instead of going stale in your config.

```ts
import { SERVER_ONLY_SUBPATHS } from "@codefast/tracking/tooling/import-protection";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";

tanstackStart({ importProtection: { client: { specifiers: [...SERVER_ONLY_SUBPATHS] } } });
```

## Documentation

- [`apps/web/src/features/tracking`](../../apps/web/src/features/tracking/) — the reference consumer, wiring all of the
  above on an ISR-deployed TanStack Start site.
- [codefastlabs.com/docs/tracking](https://codefastlabs.com/docs/tracking) — the rendered docs.
- [`DECISIONS.md`](./DECISIONS.md) — why the package exists and why it is shaped this way.
- [`spec/`](./spec/README.md) — the behavioural contract as language-neutral documents, each ending in conformance
  vectors.
- [`ARCHITECTURE.md`](./ARCHITECTURE.md) — layers, the client/server split, and how the contract is tested.
- [`CHANGELOG.md`](./CHANGELOG.md) — release notes per version.

## Contributing

See the repository [contributing guide](../../CONTRIBUTING.md) for the toolchain, test taxonomy, and release flow.

## License

Released under the [MIT License](./LICENSE).
