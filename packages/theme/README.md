# @codefast/theme

Dark mode for React 19: light, dark or automatic, with no flash on load and in sync across tabs.

[![npm version](https://img.shields.io/npm/v/@codefast/theme)](https://www.npmjs.com/package/@codefast/theme)
[![license](https://img.shields.io/npm/l/@codefast/theme)](./LICENSE)

**Documentation:** [theme.codefastlabs.com](https://theme.codefastlabs.com) —
[your first switch](https://theme.codefastlabs.com/guides/tutorials/first-switch),
[guides](https://theme.codefastlabs.com/guides) and the [API reference](https://theme.codefastlabs.com/api).

Any component can read what the visitor prefers and change it, and the page has the right colors from its first frame,
even when its HTML comes from a cache.

- **No flash.** A small script in the head applies the saved preference before the browser paints. The server reads
  nothing about the visitor, so every page can be prerendered.
- **What they chose, and what they see.** The _appearance_ is the choice, which may be `automatic`. The _color scheme_
  is what the page shows, `light` or `dark`. A component gets both, and the page follows the system while the choice is
  `automatic`.
- **In step everywhere.** Other tabs follow at once. Keep the preference in a cookie, and your other subdomains follow
  too.
- **Quick, and safe when a save fails.** The page changes at once. If you save to a user's profile and the request
  fails, it goes back to what was saved.

It knows light, dark and automatic, and nothing else. Color palettes are plain CSS, as [`@codefast/ui`](../ui) ships
them.

## Installation

```bash
pnpm add @codefast/theme
# npm install @codefast/theme
```

It needs React 19 or later. It runs in [current browsers](../../SUPPORT.md#browsers) and on Node.js 24.15 or later, and
its types need TypeScript 7 or later.

## Quick start

```tsx
import { AppearanceProvider, useAppearance } from "@codefast/theme";

export function App() {
  return (
    <AppearanceProvider>
      <Page />
    </AppearanceProvider>
  );
}

function Page() {
  const { appearance, colorScheme, setAppearance, isPending } = useAppearance();

  return (
    <button disabled={isPending} onClick={() => void setAppearance(appearance === "dark" ? "light" : "dark")}>
      Preference: {appearance} — showing: {colorScheme}
    </button>
  );
}
```

`<html>` gets the class `light` or `dark`, and the matching `color-scheme`, which native controls follow. For the
`dark:` variants of Tailwind CSS to follow as well, add
[one line to your stylesheet](https://theme.codefastlabs.com/guides/tutorials/first-switch#make-dark-follow-the-class).
If a server renders your pages, add the
[script for the head](https://theme.codefastlabs.com/guides/how-to/render-without-a-flash).

## Guides

- [Build your first switch](https://theme.codefastlabs.com/guides/tutorials/first-switch), then offer all three choices
- [Render without a flash](https://theme.codefastlabs.com/guides/how-to/render-without-a-flash) from a server or a cache
- [Share one preference across subdomains](https://theme.codefastlabs.com/guides/how-to/share-across-subdomains)
- [Save the preference to a user's profile](https://theme.codefastlabs.com/guides/how-to/save-to-a-profile)

A coding agent can start from [`llms.txt`](https://theme.codefastlabs.com/llms.txt), which lists every guide as
Markdown.

## Versions

While the package is on `0.x`, breaking changes ship as minor versions. The default caret range stays inside the minor
you install, so none arrives unasked; read the [changelog](./CHANGELOG.md) before you move to the next.

## Behind the package

- [Decisions](./DECISIONS.md): why the package exists, and the choices that shape it
- [Contributing](../../CONTRIBUTING.md): how to set up the repository, test and propose a change

## License

[MIT](./LICENSE)
