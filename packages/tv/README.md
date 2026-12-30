# @codefast/tv

Typed variant styling for Tailwind CSS: a faster drop-in replacement for `tailwind-variants`.

[![npm version](https://img.shields.io/npm/v/@codefast/tv)](https://www.npmjs.com/package/@codefast/tv)
[![license](https://img.shields.io/npm/l/@codefast/tv)](./LICENSE)

**Documentation:** [tv.codefastlabs.com](https://tv.codefastlabs.com) —
[your first component](https://tv.codefastlabs.com/guides/tutorials/first-component),
[guides](https://tv.codefastlabs.com/guides) and the [API reference](https://tv.codefastlabs.com/api).

A button has a look and a size, and each is a handful of classes. You write them down once and get a function, which
takes the button's props and returns its class string.

- **Typed from the configuration.** The props are what you wrote down. A value that is not there is a type error.
- **The caller has the last word.** A `className` in the call replaces what it conflicts with, so `px-8` takes the place
  of `px-4` and does not stand beside it.
- **One call for every part.** A card with a title and a footer is one configuration, and one prop can change all of it.
- **The code you have still fits.** The configuration is that of `tailwind-variants` and gives the same classes, so for
  most codebases the move is the import.
- **Little work on each render.** A component compiles itself once it renders again, and answers a call it has seen
  before from memory ([how](./ARCHITECTURE.md#the-one-idea)).

An element that always has the same classes needs no function. For Tailwind CSS 3, stay with what you have: the merge
engine knows the classes of version 4.

## Installation

```bash
pnpm add @codefast/tv cn
# npm install @codefast/tv cn
```

[`cn`](https://github.com/shadcn-ui/cn) is the merge engine. It is a peer, so your app has one copy, at the version you
choose. The package is ES modules only. It runs in [current browsers](../../SUPPORT.md#browsers) and on Node.js 24.15 or
later, and its types need TypeScript 7 or later.

## Quick start

```ts
import { tv } from "@codefast/tv";

export const button = tv({
  base: "inline-flex items-center justify-center rounded-md font-medium",
  variants: {
    variant: {
      primary: "bg-primary text-primary-foreground",
      outline: "border border-input bg-background",
    },
    size: { sm: "h-9 px-3 text-sm", md: "h-10 px-4", lg: "h-11 px-8" },
  },
  defaultVariants: { variant: "primary", size: "md" },
});
```

`button()` returns the classes of `base`, `primary` and `md`. In `button({ size: "sm", className: "px-6" })` the size is
`sm`, and your `px-6` takes the place of its `px-3`. `button({ variant: "ghost" })` does not compile.

## Guides

- [Put variants on a React component](https://tv.codefastlabs.com/guides/how-to/put-variants-on-a-react-component)
- [Style a component with several parts](https://tv.codefastlabs.com/guides/how-to/style-a-component-with-several-parts)
- [Build one component from another](https://tv.codefastlabs.com/guides/how-to/build-one-component-from-another)
- [Teach the merge your own classes](https://tv.codefastlabs.com/guides/how-to/teach-the-merge-your-own-classes), if
  your theme adds names to Tailwind's
- [How the class string is built](https://tv.codefastlabs.com/guides/explanation/how-the-class-string-is-built), and
  [why a class is missing](https://tv.codefastlabs.com/guides/how-to/find-out-why-a-class-is-missing)
- Migrate from [`tailwind-variants`](https://tv.codefastlabs.com/guides/how-to/migrate-from-tailwind-variants) or
  [`class-variance-authority`](https://tv.codefastlabs.com/guides/how-to/migrate-from-class-variance-authority)

A coding agent can start from [`llms.txt`](https://tv.codefastlabs.com/llms.txt), which lists every guide as Markdown.

## Versions

While the package is on `0.x`, breaking changes ship as minor versions. The default caret range stays inside the minor
you install, so none arrives unasked; read the [changelog](./CHANGELOG.md) before you move to the next.

## Behind the package

- [Decisions](./DECISIONS.md): why the package exists, and the choices that fix its API
- [Architecture](./ARCHITECTURE.md): how a configuration is compiled, and when
- [Benchmarks](../../benchmarks/tv): the same work through `tailwind-variants` and `class-variance-authority`; run them
  to see the figures
- [Contributing](../../CONTRIBUTING.md): how to set up the repository, test and propose a change

## License

[MIT](./LICENSE)
