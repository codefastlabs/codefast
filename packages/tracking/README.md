# @codefast/tracking

Typed analytics events for TanStack Start that are sent only when the visitor's consent allows.

[![npm version](https://img.shields.io/npm/v/@codefast/tracking)](https://www.npmjs.com/package/@codefast/tracking)
[![license](https://img.shields.io/npm/l/@codefast/tracking)](./LICENSE)

**Documentation:** [tracking.codefastlabs.com](https://tracking.codefastlabs.com) —
[your first event](https://tracking.codefastlabs.com/guides/tutorials/first-event),
[guides](https://tracking.codefastlabs.com/guides) and the [API reference](https://tracking.codefastlabs.com/api).

You list the events that your app may send. `track()` takes one of them, checks its properties, and hands it to Google
Analytics, Vercel, an ad platform or a function of your own, each only if the visitor's consent allows or you declare it
exempt.

- **Typed from one list.** The names and properties come from your schemas, and are checked again in the browser. Any
  [Standard Schema](https://standardschema.dev) library works, so you keep the one you have.
- **Made for cached pages.** A page in a CDN cache is the same for everyone, so it starts from the strictest default.
  What the visitor's region allows comes after, on one private request.
- **Consent by purpose.** `analytics` and `ads` are allowed apart, and an ad platform waits for `ads`. Global Privacy
  Control turns ads off.
- **Destinations fail alone.** `track()` does not wait for them, and one that fails holds up neither the others nor the
  page.

It is not for every app. There is no tracker on the server and no hosted dashboard, and the server adapter is written
for TanStack Start.

## Installation

```bash
pnpm add @codefast/tracking
# npm install @codefast/tracking
```

Add a schema library too, such as `zod`. The other peers are optional, and each belongs to one part: React 19 to the
hooks, the banner and the root entry, which exports them (without React, import from the deeper paths),
`@tanstack/react-start` to the server adapter, `@vercel/analytics` to that destination. The package runs in
[current browsers](../../SUPPORT.md#browsers) and on Node.js 24.15 or later, and its types need TypeScript 7 or later.

## Quick start

```ts
import { defineEventCatalog } from "@codefast/tracking";
import { createClientTracker } from "@codefast/tracking/client/create-client-tracker";
import { createGoogleAnalyticsDestination } from "@codefast/tracking/destinations/google-analytics";
import { createVercelAnalyticsDestination } from "@codefast/tracking/destinations/vercel-analytics";
import * as z from "zod/mini";

// Your app's consent runtime and anonymous id, created once at startup.
import { anonymousId, consentRuntime } from "./consent";

export const catalog = defineEventCatalog({
  copy_code: { schema: z.object({ name: z.string() }) },
});

export const tracker = createClientTracker({
  anonymousId: anonymousId.getOrCreate,
  catalog,
  destinations: [
    // Cookieless and identifier-free, so it may count without consent where the law allows it.
    createVercelAnalyticsDestination({ consentRequirement: "exempt" }),
    createGoogleAnalyticsDestination(),
  ],
  getConsent: consentRuntime.getEffectiveConsent,
  isExemptionAllowed: () => consentRuntime.initialConsentStore.getSnapshot().initialConsent.mode === "opt-out",
});

export function trackCopy(name: string): void {
  tracker.track("copy_code", { name }); // typed + validated
}
```

`./consent` is where your app says what it asks for and where the answer is kept.
[The tutorial](https://tracking.codefastlabs.com/guides/tutorials/first-event) builds a small one that runs without an
analytics account.

## Guides

- [Resolve consent behind a CDN](https://tracking.codefastlabs.com/guides/how-to/resolve-consent-behind-a-cdn), then
  [ask for it](https://tracking.codefastlabs.com/guides/how-to/ask-for-consent) with a banner and a control
- [Set up Google Analytics](https://tracking.codefastlabs.com/guides/how-to/set-up-google-analytics), or
  [add an ad platform](https://tracking.codefastlabs.com/guides/how-to/add-an-ad-platform)
- [Keep an anonymous id](https://tracking.codefastlabs.com/guides/how-to/keep-an-anonymous-id), and clear it when a
  visitor says no
- [Share one choice across subdomains](https://tracking.codefastlabs.com/guides/how-to/share-across-subdomains)

A coding agent can start from [`llms.txt`](https://tracking.codefastlabs.com/llms.txt), which lists every guide as
Markdown.

## Versions

While the package is on `0.x`, breaking changes ship as minor versions. The default caret range stays inside the minor
you install, so none arrives unasked; read the [changelog](./CHANGELOG.md) before you move to the next.

## Behind the package

- [Decisions](./DECISIONS.md): why the package exists, and why it is shaped this way
- [Specification](./spec/README.md): what each part promises, in words and as data that any language can test against
- [Architecture](./ARCHITECTURE.md): the layers, and what runs in the browser and on the server
- [The sites of this repository](../../internal/docs-shell/src/privacy), which are its first user
- [Contributing](../../CONTRIBUTING.md): how to set up the repository, test and propose a change

## License

[MIT](./LICENSE)
