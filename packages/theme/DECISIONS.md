# Decisions — `@codefast/theme`

## Charter

**Problem.** A React app's light / dark / automatic preference has to show the right colors on the first frame, on pages
that are statically prerendered and served from a CDN, where server-rendered HTML alone flashes the wrong colors for a
returning visitor.

**Goals.**

- Apply the stored preference before first paint, with no flash.
- Switch the UI the moment the user chooses, and keep every open tab in step.
- Work on prerendered, CDN-served pages, with no loaders or server functions; a client-written cookie may carry the
  preference.
- Keep the user's preference and the resolved value apart in the API.

**Non-goals.**

- Server-side persistence: an app that stores the preference elsewhere passes its own `persistAppearance`.

## Appearance is the preference, color scheme is what the page shows

**Status:** Accepted

**Context.** A preference of `automatic` and the light or dark value it resolves to are different things, and one word
for both makes every API that touches them ambiguous.

**Decision.** The vocabulary follows Apple's Human Interface Guidelines: the _appearance_ (`light`, `dark`, `automatic`)
is what the user chose, and the _color scheme_ (`light`, `dark`) is what the page applies after `automatic` resolves.
Neither is called a theme.

**Consequences.** Every export names which one it carries (`Appearance`, `ColorScheme`, `resolveColorScheme`), and
`<html>` carries both: the color scheme as a class and the `color-scheme` property, the appearance as `data-appearance`.

## The preference lives in `localStorage`

**Status:** Superseded by
[The preference may live in a shared first-party cookie](#the-preference-may-live-in-a-shared-first-party-cookie)

**Context.** Prerendered HTML is cached and shared across visitors, so nothing the server renders can carry one
visitor's preference.

**Decision.** The default persistence is `localStorage`, read by the provider in its first render and by an inline
`<AppearanceScript>` in `<head>` before the browser paints. The server renders the defaults, and the script corrects
`<html>` before first paint.

**Consequences.** The package needs no cookies, loaders or server functions. Markup that depends on the preference still
hydrates against the server's default once. A custom `persistAppearance` replaces the `localStorage` write, which leaves
the pre-paint script nothing to read on the next visit.

## The preference may live in a shared first-party cookie

**Status:** Accepted

**Context.** Sites on sibling subdomains of one registrable domain share a visitor, but `localStorage`, the
`BroadcastChannel` and the `storage` event all stop at the origin, so each subdomain asks for the appearance again
([research](../../docs/research/cross-subdomain-preferences.md)).

**Decision.** `localStorage` stays the default; a declarative `storage` option, shared by the provider and the script,
can name a first-party cookie instead. It is data, not a function, because the script inlines it.

- The cookie holds only `light` or `dark`, and choosing `automatic` deletes it, so a visitor who never chooses carries
  none. The script and the provider read it from `document.cookie` before falling back to a legacy `localStorage` key,
  and every write removes that key.
- It is written `Path=/; SameSite=Lax`, `Secure` on HTTPS, never `HttpOnly`, with a `Max-Age` the app chooses (400 days
  is the cap Chrome and RFC 6265bis apply). `Domain` is added only when the host sits under it, so preview hosts on the
  Public Suffix List and `localhost` fall back to a host-only cookie.
- Tabs on other subdomains re-read it on the Cookie Store `change` event where the browser has one, and whenever the
  page becomes visible.

**Consequences.** The package still needs no loaders or server functions, and the server still renders the defaults. On
Safari a script-written cookie is deleted after seven days of browser use without a click on the site, as `localStorage`
is, so the move keeps the lifetime there; only a cookie set by a same-origin server response survives, and re-issuing it
is the app's job. Because a deleted cookie falls back to the provider's `appearance` prop, that fallback stays
`automatic` with cookie storage.

## The context carries a store that never changes

**Status:** Accepted

**Context.** The provider kept the appearance in React state and put it in its context value. The value changed right
after hydration whenever the visitor differed from what the server rendered: a stored preference, or an OS color scheme
other than the default under `automatic`. React then client-renders every Suspense boundary still dehydrated beneath the
provider, so a lazily hydrated island loses its server HTML until it opens, and a consumer that renders the preference
fails hydration.

**Decision.** The context carries an `AppearanceStore` (`subscribe`, `getSnapshot`, `getServerSnapshot`) that the
provider creates once and never replaces. `useAppearance` reads it through `useSyncExternalStore`. The server snapshot
is what the server rendered (the `appearance` prop, `automatic` resolved to `DEFAULT_COLOR_SCHEME`), so hydration
matches; React then moves each consumer to the client state, which is read from the storage the pre-paint script read.
The store also writes `<html>`, persists optimistically with last-write-wins, and follows the OS, other tabs and the
shared cookie.

**Consequences.** A change re-renders only the components that call `useAppearance`, and no update reaches the tree
under the provider. A consumer renders the server's default during hydration and the visitor's value just after, so
preference-dependent markup needs no mounted flag. Updates are synchronous rather than transitions. `AppearanceContext`
now carries a store, so a custom provider or a test passes one; the state type is `AppearanceState`.

## License

Released under the [MIT License](./LICENSE).
