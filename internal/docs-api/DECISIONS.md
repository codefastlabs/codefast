# Decisions — `@internal/docs-api`

## Charter

**Problem.** An API page written by hand drifts from the package the moment a signature or a comment changes, and one
generated from `src/` can show what the published build does not export. The
[docs sites architecture](../../docs/proposals/docs-sites-architecture.md) asks for the API reference to be built from
the `dist/` of the release being deployed, inside the site build.

**Goals.**

- Read each `package.json#exports` `types` target the outline names from `dist/` with TypeScript 7's type server, and
  parse every comment with `@microsoft/tsdoc`.
- Place every export on exactly one page of an authored outline (`docs/api.json`), and fail the build when one is
  unplaced, placed twice, or named but not exported.
- Serve the reference to the site build as virtual modules, one chunk per page; never write it to disk.

**Non-goals.**

- Rendering: the shell owns the API page and overview.
- Extracting from source syntax: only declarations are read, built or emitted, and their `.d.ts.map`, to link each one
  to its source line.
- A second TypeScript: the extractor uses the workspace's `typescript`.

## The type server is imported from `typescript/unstable/sync`

**Status:** Superseded by
[The type server is imported from `typescript/sync`](#the-type-server-is-imported-from-typescriptsync)

**Context.** TypeScript 7.0 exposes its type-server API only under `typescript/unstable/*`; `typescript/sync` arrives
with 7.1. The CLI's type-aware audits use the same API from `packages/cli/src/core/type-server.ts`.

**Decision.** Import `typescript/unstable/sync` and `typescript/unstable/ast`, and move to `typescript/sync` in the same
change that moves the CLI's type server to TypeScript 7.1.

**Consequences.** A TypeScript minor can change the unstable API; `pnpm --filter @internal/docs-api test` reads a
fixture package through it and fails when it does.

## Exports are placed by module, and a named export overrides its module

**Status:** Accepted

**Context.** Listing every export by name in the outline repeats the package's index, and a new export would need an
outline edit before the site builds. Placing only by module cannot split one module across pages.

**Decision.** A page lists emitted modules (`container/container`), whose exports land on it, and may name exports,
which land on it whatever module declares them. A page shows named exports first, then module exports in the order the
entry exports them.

**Consequences.** A new export in a listed module appears on its page with no outline edit; one in a new module fails
the build until the outline places it.

## Large interfaces show a collapsed signature

**Status:** Superseded by [What no row says stays in the block](#what-no-row-says-stays-in-the-block), and which members
are listed by
[The member table lists a wrapped library's props, never an element's](#the-member-table-lists-a-wrapped-librarys-props-never-an-elements)

**Context.** An interface with many members repeats its member table in its signature block, which then pushes the table
below the fold.

**Decision.** An interface or class with more members than `COLLAPSE_MEMBERS` shows its heading with `{ … }`; the member
table lists every member, own members first, then inherited ones with the interface that declares them.

**Consequences.** The full declaration of a large interface is one click away, on GitHub, through the source link.

## The member table lists what the package declares

**Status:** Superseded by
[The member table lists a wrapped library's props, never an element's](#the-member-table-lists-a-wrapped-librarys-props-never-an-elements)

**Context.** A component's props interface extends React's, so listing every inherited member put hundreds of DOM
attributes and event handlers in its table, above nothing the package wrote about them.

**Decision.** The member table lists a member only when its declaration is in the package's `dist/`. A member a
dependency declares is left to the type the signature names in its `extends` clause.

**Consequences.** A table shows what the package adds or overrides; `extends ComponentProps<"button">` in the signature
stands for the rest. An interface whose members all come from a dependency has an empty table.

## The reference reads object types and comment Markdown, and leaves out internals

**Status:** Accepted; which aliases list members is superseded by
[The member table lists a wrapped library's props, never an element's](#the-member-table-lists-a-wrapped-librarys-props-never-an-elements)

**Context.** `@codefast/theme` declares its props as aliases of an object type, so its pages showed no property and no
default. TSDoc knows no list, no `**strong**` and no bare URL, so comments that use them printed their marks. Constants
tagged `@internal` had full sections.

**Decision.** An alias whose right side is an object type lists its members as an interface does. A line that starts
with `- `, or a run that starts with `1. `, is a list item; `**strong**`, `*emphasis*` and a bare URL are drawn as such.
An export tagged `@internal` is left out.

**Consequences.** An alias of an intersection or a union still shows its signature alone. A nested list is drawn flat.

## The type server is imported from `typescript/sync`

**Status:** Accepted

**Context.** TypeScript 7.1 ships its API under `typescript/sync` and `typescript/ast`, and drops the `unstable/` paths
7.0 had.

**Decision.** The extractor imports `typescript/sync` and `typescript/ast`, as the CLI's type server does. It opens its
throwaway project with `createSnapshot`.

**Consequences.** Neither runs on TypeScript 7.0, which is why `@codefast/cli` asks for 7.1 as its optional peer.
`pnpm --filter @internal/docs-api test` reads a fixture package through the API and fails when a release changes it.

## A dev server emits the declarations it reads

**Status:** Accepted

**Context.** A site build reads the `dist/` of the release it deploys. A dev server reading it too would need a build to
start and another to show an edited comment.

**Decision.** With `fromSource`, which `docsSiteConfig` sets in dev, the extractor has the type server emit the
package's declarations from `src/` with its `tsconfig.build.json`, and lays them over `dist/` in memory with a manifest
that has no `source` condition. Extraction is the same from there. The workspace packages a declaration imports resolve
to source. An edit under `src/` drops the reference, so the next page load reads it again.

**Consequences.** Nothing is written and no `dist/` is read, so a stale one cannot show. The reference is what a build
of the same source gives, except that a symbol re-exported from another workspace package names its source module. An
open page keeps the reference it loaded until the next load.

## The member table lists a wrapped library's props, never an element's

**Status:** Accepted; which unions have a table is superseded by
[A union has a table when it can say which side takes a property](#a-union-has-a-table-when-it-can-say-which-side-takes-a-property),
and what an undescribed prop shows by
[A prop its library leaves undescribed takes a line from the outline](#a-prop-its-library-leaves-undescribed-takes-a-line-from-the-outline)

**Context.** Most `@codefast/ui` parts wrap a library, and their props are `ComponentProps<typeof X>`. Listing only what
the package declares left such a page without the props a reader came for, such as the accordion's `type`. Listing every
member would bring back the HTML attributes of the element under it. The file a member is declared in tells the two
apart.

**Decision.** The table lists the package's own members, then those a dependency declares, and names the dependency. It
never lists what React's types or TypeScript's own libraries declare, which is every HTML attribute and DOM event
handler. Nor does it list an element's children, class, style, id, ARIA attributes or handlers when a library declares
them again with React's type, a component's own `className` or `style`, or Radix's `__scope…` props.

- An alias of any type with members is read as an interface is. A member that one side of a union takes names the
  property and the values that select that side.
- A type has no table when one would mislead: a union whose sides no property tells apart, a type that waits for a type
  parameter, or a branded primitive.
- A library's type is printed resolved, and so is a variant's, which shows its values. The package's other types are
  shown as written.
- `@defaultValue` is read, and `@default`, which libraries write as often.
- A library that declares more than `LIBRARY_MEMBER_LIMIT` members of a type is named with their number and its
  homepage, and its members are not listed.

**Consequences.** A library's update can change a table with no change in the package. Its descriptions are the
library's, and a prop it leaves undescribed shows none.

## An outline says when each module is its own import path

**Status:** Accepted

**Context.** An export names the first entry the reference read it from, which for almost all of `@codefast/ui` is the
package root. Its README and its component pages import every component from a path of its own, so the two tabs of the
site gave a visitor two answers. `@codefast/di` publishes a path for each module too, and its users import from the
root.

**Decision.** With `subpaths` in its `api.json`, a package's exports name the published subpath of the module that
declares them. An export no published module declares, such as `toast`, which comes from a library, names the first
subpath that passes it on. Without the option an export names its entry.

**Consequences.** The path follows `package.json#exports`, so a component that gains or loses one changes its page with
no edit. A page whose exports come from many paths, such as the hooks', leaves each path to its export.

## A union has a table when it can say which side takes a property

**Status:** Accepted

**Context.** The props of `InputOTP` are a union: one side takes `render`, the other `children`, and each refuses the
other's with `?: never`. No literal tells the sides apart, so the page had no table and none of `maxLength`, `value` or
`onComplete` was listed.

**Decision.** A property that some sides take and others refuse tells them apart, as a literal such as `type` does. A
property only some sides take is listed with what selects those sides, a literal first and then a property they refuse:
`render`, when `children` is `undefined`. A union has no table when nothing can be named for one of its properties.

**Consequences.** `InputOTPProps` has a table. `BindingDefinition` in `@codefast/di` and `DrawerProps` have none: a
binding refuses `to` for several reasons, and a drawer takes `fadeFromIndex` only with a `snapPoints` that both of its
sides accept.

## A prop its library leaves undescribed takes a line from the outline

**Status:** Accepted

**Context.** Radix UI writes no comment on most of the props its parts share, so `open`, `side`, `disabled` and
`asChild` stood in the tables of `@codefast/ui` without a word, each on many parts. Declaring such a prop again on every
part to describe it would repeat one sentence many times over.

**Decision.** `libraryProps` in `api.json` holds one line for each of these props, written as the comment the library
left out, `@defaultValue` included, and the table shows it wherever a library declares the prop and says nothing. A
comment always wins: the library's own, or that of a part which declares the prop again because it means something else
there or has another default. The package's own props never take a line, since they are described where they are
declared. A line that no prop needs fails the build.

**Consequences.** An editor still shows nothing for these props, whose type is the library's. When a library starts to
describe one on every part, the build asks for its line to go. Nothing finds a part where a line is wrong: whoever wraps
a part reads its props once.

## What no row says stays in the block

**Status:** Accepted; supersedes
[Large interfaces show a collapsed signature](#large-interfaces-show-a-collapsed-signature)

**Context.** The reference kept the description of a member's comment and dropped the rest. It took every comment off
the block above the members, and the whole body off the block of a large type. What a declaration said anywhere else was
on no page: of an overload after the first, of a call signature, or of a property inside an inline type.

**Decision.** An export and each of its members, every overload among them, carry their own signature and all that their
comment says. A comment on anything else stays in the block, right above what it is about.

- **The block above a list of members** has the first line of the type, then what no row lists, then `…`. No row lists a
  call signature, a constructor, a static member or a prop of the element under a part, and a row gives a type without
  the comments inside it. Up to `COLLAPSE_MEMBERS` properties are few enough to stand in the block as well.
- **A declaration is printed for the column it stands in.** Its comments keep to `LINE_LENGTH`, and a signature that
  would pass it has a parameter a line, wherever in the declaration it stands. Where a function takes its only parameter
  apart, each name has a line; a component keeps them on one, because its table lists them.
- **What is not for a caller is left out:** a private or protected member, `@privateRemarks`, `@decorator` and the
  compiler's JSX tags.

**Consequences.** A property whose type has comments inside stands in its row and in the block. A new kind of
declaration has to be given a row or left in the block, and
[the shell's test](../docs-shell/DECISIONS.md#an-api-page-shows-all-that-the-declarations-say) fails until one is done.
