# @codefast/ui

Accessible React components on [Radix UI](https://www.radix-ui.com/) and Tailwind CSS 4, imported one by one and themed
in plain CSS.

[![npm version](https://img.shields.io/npm/v/@codefast/ui)](https://www.npmjs.com/package/@codefast/ui)
[![license](https://img.shields.io/npm/l/@codefast/ui)](./LICENSE)

**Documentation:** [ui.codefastlabs.com](https://ui.codefastlabs.com) —
[your first screen](https://ui.codefastlabs.com/guides/tutorials/build-your-first-screen),
[guides](https://ui.codefastlabs.com/guides) and
[every component, live, with its source](https://ui.codefastlabs.com/components).

Keyboard, focus and ARIA behavior come from Radix; every component, its prop types and the variants behind it are their
own subpath export, themed in plain CSS, and you bring the Tailwind pipeline that compiles the stylesheets
([why](./DECISIONS.md#charter)).

## Installation

```bash
pnpm add @codefast/ui @codefast/theme
# npm install @codefast/ui @codefast/theme
# yarn add @codefast/ui @codefast/theme
```

`@codefast/theme` is a required peer, because `Toaster` takes its color scheme from the enclosing `AppearanceProvider`.
The other peers and the Node.js floor are declared in [`package.json`](./package.json) (`peerDependencies`,
`engines.node`); the browser and TypeScript floors are in the [support policy](../../SUPPORT.md). Tailwind CSS 4 is
needed at build time — the stylesheets are Tailwind source, compiled by your pipeline. While the package is on `0.x`,
breaking changes ship as minor versions. The default caret range stays inside the minor you install, so none arrives
unasked; read the [changelog](./CHANGELOG.md) before you move to the next.

## Quick start

Import Tailwind, a palette, and the preset — in that order — in your global stylesheet:

```css
@import "tailwindcss";
@import "@codefast/ui/css/themes/neutral.css";
@import "@codefast/ui/css/preset.css";
```

Then use any component:

```tsx
import { Button } from "@codefast/ui/button";

export function MyPage() {
  return <Button variant="outline">Click me</Button>;
}
```

`@codefast/ui/css/style.css` bundles those three imports into one entry. Use it when the neutral palette is the one you
want:

```css
@import "@codefast/ui/css/style.css";
```

## Per-component imports

Every component ships as its own subpath export, named after the component, so your bundle carries only what you use:

```tsx
import { Button } from "@codefast/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@codefast/ui/dialog";
```

Prop types travel with their component:

```tsx
import type { ButtonProps } from "@codefast/ui/button";

export function SubmitButton(props: ButtonProps) {
  return <Button type="submit" {...props} />;
}
```

All components, prop types, hooks, and variants are also re-exported from the root entry, `@codefast/ui`.

Beyond the components, the package exposes:

- `@codefast/ui/hooks/*` — standalone hooks such as `useMediaQuery` (`@codefast/ui/hooks/use-media-query`),
  `useIsMobile`, `useCopyToClipboard`, `useMutationObserver`, `usePagination`, `useHasHydrated`, `useLatest`, and
  `useScrollTabStop`.
- `@codefast/ui/variants/*` — the variant functions behind the styled components, such as `buttonVariants` from
  `@codefast/ui/variants/button`, for styling an element that isn't the component itself.
- `@codefast/ui/primitives/*` — unstyled building blocks the styled components are composed from.
- `@codefast/ui/lib/utils` — `cn()` for merging class names and `tv()` for declaring variants, plus the `VariantProps`
  type.

For example, to style a link like a button:

```tsx
import { cn } from "@codefast/ui/lib/utils";
import { buttonVariants } from "@codefast/ui/variants/button";

export function DocsLink() {
  return (
    <a className={cn(buttonVariants({ variant: "outline", size: "sm" }), "no-underline")} href="/docs">
      Read the docs
    </a>
  );
}
```

## Slots and `asChild`

Every element a component renders carries a `data-slot` naming the component that styles it, and components select each
other by it — `AvatarGroup` rings its children through `[data-slot=avatar]`. A part that adds behavior but no styling —
a dialog, popover, hover-card or tooltip trigger, a close, an anchor — lends no slot when it composes onto its child
with `asChild`, so the child keeps its own:

```tsx
<HoverCardTrigger asChild>
  <Avatar /> {/* data-slot="avatar", still ringed by AvatarGroup */}
</HoverCardTrigger>
```

A behavior wrapper of your own does the same with `behaviorSlot` from `@codefast/ui/lib/slot`
([why](./DECISIONS.md#data-slot-names-the-component-that-styles-the-element)).

## Theming

Theme tokens live in plain CSS files. Swap `themes/neutral.css` in the imports above for any palette under
`@codefast/ui/css/themes/` — one file per palette, listed in [`src/css/themes/`](./src/css/themes).

Each palette defines light tokens on `:root` and dark tokens under `.dark`. Toggle the dark color scheme by adding the
`dark` class to `<html>`, or any ancestor:

```ts
document.documentElement.classList.toggle("dark", isDark);
```

To customize, override CSS custom properties after the imports. Palette tokens such as `--primary` come from the theme
file; shape tokens such as `--radius` come from the preset — so declare your overrides after both:

```css
@import "tailwindcss";
@import "@codefast/ui/css/themes/neutral.css";
@import "@codefast/ui/css/preset.css";

:root {
  --radius: 0.5rem;
  --primary: oklch(0.4 0.2 260);
}

.dark {
  --primary: oklch(0.72 0.18 260);
}
```

## Documentation

- [ui.codefastlabs.com](https://ui.codefastlabs.com) — live previews and copy-ready source for every component:
  [getting started](https://ui.codefastlabs.com/guides/tutorials/build-your-first-screen) and the
  [component gallery](https://ui.codefastlabs.com/components).
- [`DECISIONS.md`](./DECISIONS.md) — why the package exists and the conventions its components follow.
- [`CHANGELOG.md`](./CHANGELOG.md) — release history.

## Contributing

The package is developed in the [codefast monorepo](https://github.com/codefastlabs/codefast); the repo-wide
[contributing guide](../../CONTRIBUTING.md) covers setup, the test taxonomy, and the release flow.

## License

Released under the [MIT License](./LICENSE).
