# @codefast/ui

## 0.18.0

### Minor Changes

- [#1536](https://github.com/codefastlabs/codefast/pull/1536) `SidebarTrigger`, `CarouselPrevious` and `CarouselNext` draw their own content, and their types say so.

  - **Breaking:** they no longer accept `asChild`, which threw, or `children`, which was ignored → remove both. For a
    sidebar control of your own, call `toggleSidebar` from `useSidebar` in a `Button`.

- [#1561](https://github.com/codefastlabs/codefast/pull/1561) `@codefast/ui/resizable` exports `usePanelRef` and `useGroupRef`, with `usePanelCallbackRef` and `useGroupCallbackRef`,
  so a button of your own can collapse, expand or resize a panel.

- [#1554](https://github.com/codefastlabs/codefast/pull/1554) The keyboard scrolls long text in `ScrollArea`, `DialogBody`, `AlertDialogBody`, `SheetBody`, `SidebarContent`,
  `AttachmentGroup` and `Table`, in Safari and inside dialogs too.

  - `ScrollArea` hands `aria-label`, `aria-labelledby`, `role` and `tabIndex` to the part that scrolls.
  - `useScrollTabStop` lets the keyboard scroll an element of your own.
  - In React Server Components, `Table`, `Attachment` and the dialogs now need a `"use client"` file around them.

### Patch Changes

- [#1517](https://github.com/codefastlabs/codefast/pull/1517) `CommandDialog` returns focus to the control that opened it when it closes, instead of leaving it on the page.

- [#1561](https://github.com/codefastlabs/codefast/pull/1561) An open accordion section grows with its text, and a scroll area takes a max height.

  - `AccordionContent` cut off text that wrapped, or that arrived, while the section was open.
  - `ScrollArea` with a `max-h-*` ran past it instead of scrolling.

- [#1534](https://github.com/codefastlabs/codefast/pull/1534) The types of the chart tooltip and of `Calendar` reach every consumer.

  - `ChartTooltipProps` and `ChartTooltipContentProps` resolve under `moduleResolution: "nodenext"`, where they failed to
    compile or, with `skipLibCheck`, accepted any payload.
  - The root entry exports `CalendarProps` and `CalendarDayButtonProps`.

- [#1541](https://github.com/codefastlabs/codefast/pull/1541) More props of the Layout components say what they do, and their defaults, where the library under them leaves them bare:
  `Accordion`'s `type`, `AspectRatio`'s `ratio`, `Collapsible`'s state props, `ResizablePanel`'s `panelRef`,
  `ScrollArea`'s `type`, `scrollHideDelay` and `dir`, and `Separator`'s `orientation` and `decorative`.

- [#1535](https://github.com/codefastlabs/codefast/pull/1535) The props of the Layout components say what they do, and their defaults, in the editor and in the declarations.

  - `useSidebar` documents the name it takes and what it returns.
  - `ResizableGroup` says that its parent sets its size.

- [#1536](https://github.com/codefastlabs/codefast/pull/1536) `SidebarProvider` with `onOpenChange` and no `open` keeps its own state, where its trigger, rail and shortcut did
  nothing.

- [#1550](https://github.com/codefastlabs/codefast/pull/1550) A `Sidebar` closed with `collapsible="offcanvas"` takes its buttons out of the Tab order.

  - `variant="inset"` makes the page a card beside a sidebar on the right too.
  - `SidebarMenuAction` and `SidebarGroupAction` are 24px targets on wide screens.
  - Actions and badges sit in the middle of a `size="lg"` row.
  - `SidebarSeparator` ends inside the sidebar, and `SidebarMenuSkeleton` shows up in light mode.

## 0.17.0

### Minor Changes

- [#1426](https://github.com/codefastlabs/codefast/pull/1426) Form controls take their name from their label.

  - **Breaking:** `CheckboxGroupItem`, `CheckboxCardsItem` and `InputOTP` no longer set a default `aria-label`, which
    overrode a `Label`; give an unlabelled one an `aria-label`.
  - A single-thumb `Slider` passes `aria-label`, `aria-labelledby` and `aria-describedby` to its thumb.
  - `ProgressCircle` accepts `aria-label` and `aria-labelledby`.

- [#1426](https://github.com/codefastlabs/codefast/pull/1426) `EmptyMedia` carries its own name as its `data-slot`.

  - **Breaking:** `data-slot="empty-icon"` → `data-slot="empty-media"`; update any selector on it.

- [#1426](https://github.com/codefastlabs/codefast/pull/1426) `className` on `RadioCardsItem` styles the card, as it does on `CheckboxCardsItem`.

  - **Breaking:** `RadioCardsItem` `className` → `radioClassName` for classes meant for the radio button.

### Patch Changes

- [#1456](https://github.com/codefastlabs/codefast/pull/1456) Fix components that did less than they promise.

  - `Drawer` moves focus inside as it opens, unless `autoFocus={false}`.
  - `ItemTitle` cuts to one line, `AvatarGroup` overlaps under right to left, and `ChartContainer` and `NavigationMenu`
    without a viewport fit a phone.
  - `InputNumber` ignores letters typed with Shift.
  - `SidebarInset` takes `asChild`.

- [#1426](https://github.com/codefastlabs/codefast/pull/1426) Fix feedback and display components.

  - `ProgressCircle` `showValue` prints the percentage of the `min` to `max` range, or the `formatValue` text, and
    `animated={false}` stops the ring easing.
  - A vertical `Carousel` scrolls with the up and down arrow keys, and `opts.axis` is respected.
  - `Spinner` carries a `data-slot`.
  - `ChartLegendContent` no longer repeats React keys.

- [#1426](https://github.com/codefastlabs/codefast/pull/1426) Fix form control behaviour.

  - `FormControl` is described only by what is on screen, and `FormMessage` errors are announced.
  - `ToggleGroup` applies `orientation` to the arrow keys.
  - `InputOTPSlot` shows the placeholder.
  - Clearing `InputSearch` focuses the input.
  - `Calendar` without a `locale` renders the same on server and client; a `Slider` without a value draws one thumb.

- [#1498](https://github.com/codefastlabs/codefast/pull/1498) - `MenubarTrigger` shows the focus outline when the keyboard reaches it.
  - `Carousel` changes slides without the animation under `prefers-reduced-motion: reduce`. An entry for the same query in
    `opts.breakpoints` wins.

- [#1501](https://github.com/codefastlabs/codefast/pull/1501) `MessageScroller` lands where it is asked to, also among messages it has not drawn yet.

  - A list with long messages opens at the newest one without `autoScroll`, and at the right turn with `last-anchor`.
  - `scrollToEnd`, `scrollToMessage` and `MessageScrollerButton` reach their target in one go.
  - With `autoScroll`, the button's smooth scroll is no longer cut short.

- [#1426](https://github.com/codefastlabs/codefast/pull/1426) Fix navigation, overlay and layout components.

  - `Sheet` and `Drawer` slide from the edge they sit on under right to left.
  - `ScrollArea` applies `size`, and an active `NavigationMenuLink` its style.
  - `ContextMenu` animates out and portals its submenus.
  - `Sidebar` props reach the phone sheet, and `className` only the container.
  - `DirectionProvider` accepts `direction` alone.

- [#1497](https://github.com/codefastlabs/codefast/pull/1497) Mirror two more parts under right to left.

  - `Calendar` takes the direction of its arrow keys from `DirectionProvider`; `dir` on the calendar still wins.
  - `Progress` fills from the right under `dir="rtl"`.

- [#1500](https://github.com/codefastlabs/codefast/pull/1500) More motion stops under `prefers-reduced-motion: reduce`.

  - Every smooth scroll of the message scroller jumps, from its button or a command.
  - `useAnimatedValue`, and with it the number in `ProgressCircle`, goes straight to its target.
  - `scroll-behavior: smooth` is off for the whole page.

- [#1391](https://github.com/codefastlabs/codefast/pull/1391) Every `Select` part now has a doc comment, so editor hovers and the API reference describe what each part does.

- [#1429](https://github.com/codefastlabs/codefast/pull/1429) Fix `Sidebar`, `CommandDialog` and `ToggleGroup`.

  - Under right to left, a docked `Sidebar` sits on the edge its space and phone sheet use: `side="left"` is the right
    edge. Drop any `side` swapped by hand.
  - A closed `CommandDialog` no longer leaves its title and description in the page.
  - `ToggleGroup` keeps its `spacing` when given a `style`.

- [#1495](https://github.com/codefastlabs/codefast/pull/1495) Fix the keyboard in `Sidebar` on a narrow screen.

  - The first Escape closes the sheet, also when a `SidebarMenuButton` with a `tooltip` has the focus.
  - Closing the sheet gives the focus back to the button that opened it.
  - A hidden `tooltip` no longer describes its button to a screen reader.

- [#1364](https://github.com/codefastlabs/codefast/pull/1364) A `ToggleGroup` with `type="single"` now behaves as the radio group it announces: an arrow key, Home, End, PageUp or
  PageDown that moves focus also checks the item it lands on and calls `onValueChange`, and only the checked item is a tab
  stop, from the first render on. `type="multiple"` keeps moving focus only.

- [#1363](https://github.com/codefastlabs/codefast/pull/1363) `Toggle` and `ToggleGroupItem` hover at half the muted background, lighter than the pressed or checked state, so a
  hovered item no longer reads as a second selection.
- Updated dependencies:
  - @codefast/theme@0.13.0
  - @codefast/tv@0.13.0

## 0.16.1

### Patch Changes

- [#1238](https://github.com/codefastlabs/codefast/pull/1238) Depends on `@codefast/tv`, the new name of `@codefast/tailwind-variants`. A project that imports `tv` from
  `@codefast/tailwind-variants` alongside `@codefast/ui` should switch to `@codefast/tv` so one copy is installed.
- Updated dependencies:
  - @codefast/tv@0.12.0

## 0.16.0

### Minor Changes

- [#1188](https://github.com/codefastlabs/codefast/pull/1188) Every `@codefast/*` package now requires Node.js 24.15 or later and drops Node 22. The packages ship as one set, so they
  share one floor instead of each sitting on its own 22.x release. `@codefast/typescript-config` removes the `node22.json`
  and `node22-dom.json` overlays; extend a preset alone. `codefast audit engines` reports a published package whose floor
  differs from the highest one any published package declares.

### Patch Changes

- [#1209](https://github.com/codefastlabs/codefast/pull/1209) `useAnimatedValue` keeps its pending animation frame in a local object instead of reassigning a captured variable, which
  React Compiler's immutability rule rejects; its behavior is unchanged. The benchmark viewer's chart does the same for
  its resize frame and now cancels a pending one when it unmounts.

- [#1172](https://github.com/codefastlabs/codefast/pull/1172) Depends on `cn` instead of `tailwind-merge`, the merge engine `@codefast/tailwind-variants` now takes as its peer.
- Updated dependencies:
  - @codefast/tailwind-variants@0.11.0
  - @codefast/theme@0.12.0

## 0.15.0

### Minor Changes

- [#1158](https://github.com/codefastlabs/codefast/pull/1158) A new `control` token draws the boundary of `Input`, `Textarea`, the `Select` and `NativeSelect` triggers, `InputGroup`,
  `InputNumber`, `InputOTP`, `Checkbox`, `Radio` (and their group and card controls) and the unchecked `Switch` track,
  exposed as `border-control`, `bg-control` and `inset-ring-control`. By default it is the same hairline as `input`, so
  the controls look as they did. When the viewer asks their system for more contrast (`prefers-contrast: more`), it rises
  to WCAG 2.2 AA non-text contrast (SC 1.4.11) in every palette: the palette's neutral hue and chroma at lightness 0.645
  in light, 3.1:1 or more on `background`, `card`, `popover` and `sidebar`, and white at 36% in dark, 3.2:1 or more.

  `input` keeps its quieter roles: dark field fills, the outline `Button` and `Toggle`, the `CheckboxCards` and
  `RadioCards` borders, the `ButtonGroup` separator. A custom theme should declare `--control`, and its own
  `prefers-contrast: more` value if it wants one; until it does, `control` falls back to `input`.

- [#1153](https://github.com/codefastlabs/codefast/pull/1153) Every palette defines `success`, `success-foreground`, `warning` and `warning-foreground` in both schemes, exposed as
  `bg-success`, `text-success-foreground`, `text-warning`, `border-warning` and the rest. Light mode uses a dark green and
  amber with a `*-50` foreground, dark mode a light green and amber with a `*-950` foreground. `success` and `warning`
  clear 4.5:1 as text on `background`, `card` and `popover`, and on their own tint over them at rest and hovered (`/10`
  and `/15` light, `/20` and `/25` dark, the tints the destructive `Button`, `Badge` and `Bubble` use); each foreground
  clears 4.5:1 on its solid fill. A custom theme should declare the four tokens too.

### Patch Changes

- [#1155](https://github.com/codefastlabs/codefast/pull/1155) `destructive` text now clears 4.5:1 on its own tint in every palette. The destructive Button, Badge, Bubble and menu
  items draw `text-destructive` over a tint of the same color, and that tint pulls the fill toward the text: in light it
  measured 3.8–4.0:1 at rest and 3.1–3.3:1 hovered in all 22 palettes; in dark it held at rest on `background` but fell to
  3.9:1 on `neutral`'s popover and 4.5:1 on `stone`'s card and popover, and to 3.3–4.5:1 hovered everywhere. Light
  `destructive` moves from `red-600` to `red-700` and dark from `red-400` to `red-300`, in all 22 palettes, and the hover
  tint of the destructive Button, Badge link and Bubble eases from 20% to 15% in light and from 30% to 25% in dark — a 30%
  hover cannot reach 4.5:1 in dark with any red that still reads as red. A custom theme that sets its own `--destructive`
  should check it the same way: `tests/unit/css/themes.test.ts` holds `destructive` to 4.5:1 as plain text and on each
  tint, over `background`, `card` and `popover`, in both schemes.

## 0.14.1

### Patch Changes

- [#1140](https://github.com/codefastlabs/codefast/pull/1140) `SelectTrigger` truncates long values with an ellipsis instead of overflowing: the trigger can shrink (`min-w-0`,
  `max-w-full`) and `SelectValue` renders as a truncating block. `line-clamp-1` combined with `flex` gave no ellipsis.
  Icons inside the value stay inline. `NativeSelect` ends a long value in an ellipsis too, instead of clipping it
  mid-letter.
- Updated dependencies:
  - @codefast/theme@0.11.0

## 0.14.0

### Minor Changes

- [#1068](https://github.com/codefastlabs/codefast/pull/1068) Lower the Node.js floor from 24 to the lowest release the package, its dependencies and its full test suite run on:
  22.12 for `@codefast/cli` and `@codefast/tailwind-variants`, 22.18 for `@codefast/di` and `@codefast/di-testing`, and
  22.22.2 for `@codefast/theme`, `@codefast/tracking` and `@codefast/ui`. Each floor is type-checked against what Node 22
  ships and proven by running the package's tests on that release in CI.

- [#1125](https://github.com/codefastlabs/codefast/pull/1125) **Breaking:** `Toaster` takes its color scheme from `@codefast/theme` instead of `next-themes`, so toasts follow the
  user's appearance like every other component rather than falling back to `"system"` in an app with no `next-themes`
  provider. `@codefast/theme` 0.10 or later — the version this release ships — is now a peer dependency, `next-themes` is
  no longer a dependency, and `Toaster` must render inside an `AppearanceProvider` — outside one it throws, as
  `useAppearance` does.

### Patch Changes

- [#1060](https://github.com/codefastlabs/codefast/pull/1060) Every focusable element now draws the same solid 2px `ring` outline, offset 2px, as `Button`. An element with no focus
  style of its own (a plain link, `<summary>`, a custom `tabIndex` element) gets it from the base layer instead of the
  browser's two-tone `auto` outline, and a component's own `outline-*` utilities still override it. The sidebar parts
  (`SidebarMenuButton`, `SidebarMenuSubButton`, `SidebarMenuAction`, `SidebarGroupLabel`, `SidebarGroupAction`) and
  `ResizableSeparator` draw focus as that outline instead of a box-shadow ring, so it also shows in forced-colors mode.

- [#1124](https://github.com/codefastlabs/codefast/pull/1124) Secondary text now meets WCAG 2.2 AA contrast in every palette. In the light scheme `muted-foreground` moves from the
  500 step of the palette's neutral to its 600 step (`zinc-600`, or `gray-600`, `neutral-600`, `slate-600`, `stone-600`),
  so descriptions, placeholders, table captions and `Kbd` clear 4.5:1 on `muted` as well as on `background`, `card` and
  `popover`; the 500 step measured 4.3–4.5:1 on `muted`. The dark scheme already cleared it and is unchanged.
  `tests/unit/css/themes.test.ts` now checks `muted-foreground` on all four surfaces in every palette and both schemes.

- [#1071](https://github.com/codefastlabs/codefast/pull/1071) Component props that add their own members or join a variants type are declared as interfaces instead of `&`
  intersections — `ButtonProps`, `CardProps`, `FieldProps`, `ScrollAreaProps` and the other 24 — so a prop that clashes
  with the element's own now fails where it is declared rather than narrowing to `never`. Each accepts exactly the props
  it did, with one exception: `ChartLegendContentProps` takes Recharts' legend-content type for every member the two
  share, where the intersection demanded a value that satisfied both a `div` handler and a Recharts one, so it now accepts
  more. `CalendarProps`, `ToggleGroupProps` and the internal `ScopedProps` helpers stay intersections, because their base
  is a union or a type parameter.

- [#1090](https://github.com/codefastlabs/codefast/pull/1090) The preset now honours `prefers-reduced-motion` with one global rule: under `reduce`, every animation and transition,
  including those on `::before` and `::after`, runs for a near-zero duration and plays once. Closed dialogs, popovers,
  sheets and menus still unmount, because `animationend` and `transitionend` keep firing. The rule sits outside every
  cascade layer, so it beats every utility, and a layered `!important` such as `motion-reduce:duration-200!` still opts
  essential motion back in. This restores the reduced-motion coverage that most components had lost, and the per-component
  `motion-reduce:` guards on `Spinner` and `InputNumber` and the `shimmer` utility's own reduced-motion block are gone,
  since the global rule covers them.
- Updated dependencies:
  - @codefast/tailwind-variants@0.10.0
  - @codefast/theme@0.10.0

## 0.13.0

### Minor Changes

- [#1054](https://github.com/codefastlabs/codefast/pull/1054) The `@codefast/ui/lib/message-scroller/geometry`, `stores` and `types` subpaths are no longer published: they are the
  message-scroller primitive's internals. Its public types now ship from `@codefast/ui/primitives/message-scroller`, and
  `MessageScrollerButtonRenderState` and `MessageScrollerButtonDirection` — the button's `render` state and `direction` —
  are also exported from `@codefast/ui/message-scroller` and the root entry, so every type in the scroller's public
  signatures stays nameable.

- [#1056](https://github.com/codefastlabs/codefast/pull/1056) Every palette now meets WCAG 2.2 AA contrast in both color schemes. `primary` moves to the step whose label and
  `text-primary` links clear 4.5:1; `primary-foreground` turns dark on the bright dark-scheme `primary`; `ring` moves to a
  step that clears 3:1 against every surface, and the sidebar tokens follow. Focus is drawn as a solid 2px `ring` outline
  offset 2px
  (`focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring`)
  instead of a `ring` border with a 50% halo, so it keeps its contrast and survives forced-colors mode; the destructive
  Button and Badge draw it in `destructive`. The base `outline-color` every element inherits is `ring` at full strength.
  The default Button, Badge link and Bubble hover with the new `bg-primary-hover`, which pulls `primary` toward
  `foreground` instead of fading it, so the label gains contrast on hover.

## 0.12.0

### Minor Changes

- [#1052](https://github.com/codefastlabs/codefast/pull/1052) The root entry, `@codefast/ui`, now re-exports `useHasHydrated` and `useLatest`, so every published hook is reachable
  from it. The `@codefast/ui/hooks/use-message-scroller-commands`, `use-message-scroller-controller` and
  `use-message-scroller-refs` subpaths are no longer published: they pass the message-scroller primitive's private ref
  bags between its own parts and were never usable on their own — compose a scroller from
  `@codefast/ui/primitives/message-scroller` or `@codefast/ui/message-scroller` instead.

### Patch Changes

- [#1050](https://github.com/codefastlabs/codefast/pull/1050) The root entry, `@codefast/ui`, now re-exports `InputNumberField`, `InputNumberStepper`, `InputNumberIncrement` and
  `InputNumberDecrement` with their prop types, which only `@codefast/ui/input-number` offered before, so an `InputNumber`
  can be composed from the root import alone.

## 0.11.0

### Minor Changes

- [#1044](https://github.com/codefastlabs/codefast/pull/1044) A part that adds behavior but no styling — the dialog, alert-dialog, sheet, drawer, popover, hover-card, tooltip,
  dropdown-menu and collapsible triggers, `DialogClose`, `PopoverAnchor`, the menu groups and `SelectValue` among them —
  no longer stamps its `data-slot` when it composes onto a child with `asChild`, so the child keeps its own. An `Avatar`
  under `HoverCardTrigger asChild` now stays `data-slot="avatar"` and `AvatarGroup` rings it like its siblings, and a
  `Button` under `TooltipTrigger asChild` stays `data-slot="button"`. A selector on such a part's slot, like
  `[data-slot=tooltip-trigger]`, matches only when the part renders its own element. The new `behaviorSlot` in
  `@codefast/ui/lib/slot` gives a behavior wrapper of your own the same rule.

## 0.10.2

### Patch Changes

- Updated dependencies:
  - @codefast/tailwind-variants@0.9.1

## 0.10.1

### Patch Changes

- [#1027](https://github.com/codefastlabs/codefast/pull/1027) `Avatar` draws its edge in a translucent `foreground/10` instead of blending `--border` over the image with
  `mix-blend-mode`. In Chromium, a page with a few hundred blended avatars inside a sideways scroller left stretches of
  the scroller unpainted, and they stayed blank after scrolling stopped. Dark mode looks the same, since `lighten` with a
  translucent white composites like a plain overlay. In light mode the edge over white stays within a shade of `--border`,
  and over a darker photo it now darkens the rim slightly where `darken` left it unchanged.

- [#1026](https://github.com/codefastlabs/codefast/pull/1026) `SelectContent` insets its list by 4px whether or not the items sit in a `SelectGroup`. The inset lived on the group, so
  items placed straight in `SelectContent` touched the popup's edge and an item-aligned popup opened 4px right of its
  trigger. The viewport now carries the inset and keeps it when the keyboard scrolls an item into view. A group adds 8px
  only after another group, and a `SelectSeparator` between groups keeps 4px on either side, as in the other menus.

## 0.10.0

### Minor Changes

- [#976](https://github.com/codefastlabs/codefast/pull/976) `engines.node` is now `>=24.0.0`, up from `>=22.12.0`, and Node 22 is no longer supported. Node 24.0.0 is the first
  release with explicit resource management built in (`using`, `await using`, `DisposableStack`, `AsyncDisposableStack`,
  `SuppressedError`) and all of ES2025, so the packages use both as the platform ships them instead of shimming them for
  an older line, and the CI matrix runs the unit suite on 24.0.0 itself. Move to Node 24, or stay on the current minor
  while a deployment still runs Node 22.

- [#983](https://github.com/codefastlabs/codefast/pull/983) Every string a component renders on an element the app cannot reach through props now comes from a prop that defaults to
  the English text, so a UI in another language can name those controls: `InputPassword` takes `revealLabel` and
  `concealLabel`; `InputSearch` takes `clearLabel`; `DialogContent`, `DialogFooter`, `SheetContent` and `CommandDialog`
  take `closeLabel`; and `Sidebar` takes `mobileTitle` for its mobile sheet, which drops its filler description.
  `PaginationEllipsis` and `BreadcrumbEllipsis` drop screen-reader text that their `aria-hidden` wrapper kept from ever
  being read.

  **Breaking:** `InputNumber`'s `ariaIncrementLabel` and `ariaDecrementLabel` are renamed `incrementLabel` and
  `decrementLabel`, so every such prop is named for its action plus `Label`.

- [#982](https://github.com/codefastlabs/codefast/pull/982) The width where `Sidebar` switches between the docked panel and the mobile sheet is one theme variable,
  `--breakpoint-sidebar` (default `48rem`), which also mints a `sidebar:` variant. Redefine it in the app's `@theme`,
  before or after the preset, and the docked layout, `SidebarInset`'s inset spacing, `SidebarRail`, the hover-only menu
  actions and the JS switch to the sheet all follow it. The JS side matches `(width < …)`, the exact complement of the CSS
  query, so a fractional width just under 768px no longer shows no sidebar at all; `SidebarRail` no longer shows inside
  the mobile sheet.

- [#982](https://github.com/codefastlabs/codefast/pull/982) `SidebarProvider`'s ⌘B / Ctrl+B shortcut leaves the key alone while focus is in an `input`, `textarea`, `select` or
  contenteditable element, during IME composition, on auto-repeat, with Shift or Alt held, and once another handler has
  called `preventDefault()`, so ⌘B in a rich-text editor bolds without collapsing the sidebar. The new `shortcutKey` prop
  picks the key, matched case-insensitively, or turns the shortcut off with `false`.

### Patch Changes

- [#977](https://github.com/codefastlabs/codefast/pull/977) The README states the browser floor: Chrome and Edge 136, Firefox 136, and Safari 18.4 or later, the first releases that
  ship every ES2025 builtin. `@codefast/di`'s README also says what a browser program without explicit resource management
  does: it keeps `skipLibCheck` on and calls `dispose()` instead of `await using`.

- [#965](https://github.com/codefastlabs/codefast/pull/965) `README.md` now states TypeScript 7 or later as the floor for the package's types — the one compiler every `@codefast/*`
  package is built and checked with. No code or declaration changed.

- [#953](https://github.com/codefastlabs/codefast/pull/953) `Carousel` reads Embla's scroll bounds with `useSyncExternalStore` instead of copying them into state from a deferred
  effect. Its cleanup now removes the `reInit` listener as well as `select`; before, an effect re-run on the same Embla
  instance — as React's Strict Mode does in development — left a second `reInit` listener behind. `CarouselPrevious` and
  `CarouselNext` also reflect the real bounds on the first render that has an Embla instance, rather than starting
  disabled until a queued microtask ran, and that update no longer lands outside React's `act` in tests.

- [#983](https://github.com/codefastlabs/codefast/pull/983) `InputSearch` keeps its clear button disabled on a read-only field when `disabled={false}` is passed alongside
  `readOnly`; the button stayed enabled there and cleared the read-only value.

- [#980](https://github.com/codefastlabs/codefast/pull/980) The preset registers the published `dist` with Tailwind's `@source`, so an installed package styles its components
  again. It registered only `src/**/*.{ts,tsx}`, which the tarball no longer ships, so the Quick start generated none of
  the utilities the components use outside the monorepo.

- [#981](https://github.com/codefastlabs/codefast/pull/981) `Progress` forwards `value` and `max` to Radix, so a bar exposes `aria-valuenow`, `aria-valuetext`, `data-value` and a
  `loading`/`complete` `data-state`, and `getValueLabel` takes effect. It kept `value` to place the fill and never passed
  it on, so every bar announced as indeterminate. The fill now scales by `max` and clamps to it, so `value={3} max={5}`
  fills 60% of the bar, not 3%, and what the bar draws is what it announces.

- [#984](https://github.com/codefastlabs/codefast/pull/984) `SidebarProvider` registers its shortcut listener once, reading the latest state through an Effect Event, instead of
  re-registering it after every toggle. With several providers on a page, the first one now keeps the shortcut on every
  press. Re-registering moved the provider that had just toggled to the back of the listener queue, so a different sidebar
  toggled on each press.

- [#982](https://github.com/codefastlabs/codefast/pull/982) `useMediaQuery` reports `false` while hydrating and then the live match, so markup server-rendered for a desktop
  hydrates on a phone. It read `matchMedia` during the first client render, so a matching query hydrated different markup
  than the server sent and React discarded the tree to render it again; `SidebarProvider`, through `useIsMobile`, did this
  on every phone.
- Updated dependencies:
  - @codefast/tailwind-variants@0.9.0

## 0.9.3

### Patch Changes

- [#892](https://github.com/codefastlabs/codefast/pull/892) [`4c97c5b`](https://github.com/codefastlabs/codefast/commit/4c97c5b8c2314f25ee9df7eac5a4b5dd723d6d90) Thanks [@thevuong](https://github.com/thevuong)! - Lower the monorepo's Node floor from 24 to 22.12, so the packages install and run on the active Node 22 LTS line.

  `engines.node` becomes `>=22.12.0` across every package — the floor the shared toolchain (oxlint, Vite, Vitest, TanStack
  Start) already requires. Development stays on the latest Node (`.node-version`) for speed, and a CI matrix exercises the
  floor and the active LTS directly, so the floor is a contract CI proves rather than one everyone has to run.
  `@types/node` is pinned to the floor's major (`^22`), with a workspace override holding the whole tree there so a dev
  tool's `@types/node: "*"` peer can no longer pull a newer major and mask an API the floor lacks. The floor stays
  mechanical, not advisory: `@codefast/di` keeps its own `Map` upsert helpers rather than the ES2025
  `Map.prototype.getOrInsert` (which would raise the floor to 26) and its `lib` stays `ES2024`. `@codefast/cli`'s mirror
  step now calls the `node:path` functions directly instead of aliasing them, which the floor's types correctly flag as
  unbound methods.

  The shared `@codefast/typescript-config` presets pin `lib` and `target` to `ES2024` (was `ESNext`) so the compiler's
  ECMAScript surface matches the Node floor: an ES2025 builtin such as `Map.prototype.getOrInsert` now fails to type-check
  rather than compiling and crashing on Node 22.12. `@codefast/di` and `@codefast/di-testing` already pinned `lib` and are
  unchanged.

  Internal subpath imports move from a `#/` prefix to a bare `#` (`#core/token`, not `#/core/token`), and the
  `package.json#imports` keys become `#*`/`#tests/*`/`#examples/*` to match. Node's native ESM resolver rejects a
  `#/`-prefixed specifier with `ERR_INVALID_MODULE_SPECIFIER` on the whole Node 22 line (and on Node 24 before 24.14), and
  each package ships those specifiers verbatim inside its published `dist/*.js` for a consumer's Node to resolve — so this
  rename is what actually lets the packages import on the new floor. Purely internal: a consumer's own import paths are
  unchanged.

- [#892](https://github.com/codefastlabs/codefast/pull/892) [`4c97c5b`](https://github.com/codefastlabs/codefast/commit/4c97c5b8c2314f25ee9df7eac5a4b5dd723d6d90) Thanks [@thevuong](https://github.com/thevuong)! - Fix `pack-slim` stripping the stylesheet source of packages that export CSS.

  `codefast pack-slim` removed the whole `src` directory from a package's published `files`, but `@codefast/ui` and
  `@codefast/tracking` ship Tailwind source through `./css/*` → `./src/css/*`, so their published tarballs went out with
  no CSS at all and the `./css/*` export resolved to nothing. pack-slim now keeps the `src` subtrees a surviving
  `exports`/`imports` target still points into (e.g. `src/css`) and drops the rest of `src`, so the stylesheets ship while
  the TypeScript source stays out. Surfaced and now guarded by the new `codefast audit publish` check.

- Updated dependencies [[`4c97c5b`](https://github.com/codefastlabs/codefast/commit/4c97c5b8c2314f25ee9df7eac5a4b5dd723d6d90)]:
  - @codefast/tailwind-variants@0.8.1

## 0.9.2

### Patch Changes

- Updated dependencies [[`98fc6c7`](https://github.com/codefastlabs/codefast/commit/98fc6c76421c35e687f115dd4969f3cc60cd1282)]:
  - @codefast/tailwind-variants@0.8.0

## 0.9.1

### Patch Changes

- [#812](https://github.com/codefastlabs/codefast/pull/812) [`f051471`](https://github.com/codefastlabs/codefast/commit/f051471eeb33b59dcb73f977b679ba27384e3a17) Thanks [@thevuong](https://github.com/thevuong)! - Raise the published dependency floors: `zod` to 4.5.4 (`@codefast/cli`, `@codefast/theme`), `lucide-react` to 1.41.0 and
  `react-hook-form` to 7.87.0 (`@codefast/ui`).

- [#791](https://github.com/codefastlabs/codefast/pull/791) [`37a212b`](https://github.com/codefastlabs/codefast/commit/37a212b4d805588413159e11e872b98db82326bf) Thanks [@thevuong](https://github.com/thevuong)! - Point the README's license badge and "License" section at the package's own `LICENSE` file instead of the monorepo root.

- [#796](https://github.com/codefastlabs/codefast/pull/796) [`ba04d27`](https://github.com/codefastlabs/codefast/commit/ba04d2703c59a1677f52e6a9fffd0ec202328218) Thanks [@thevuong](https://github.com/thevuong)! - Rewrite the README around one structure — what the package is, installation and requirements, a complete quick start,
  the concepts in learning order, then the documents and the license — with every API claim checked against the current
  code and no figures that go stale.

- [#784](https://github.com/codefastlabs/codefast/pull/784) [`ad2f93a`](https://github.com/codefastlabs/codefast/commit/ad2f93a688e99c3ed8be6ceeae9d6cdd6be861bc) Thanks [@thevuong](https://github.com/thevuong)! - Ship the MIT `LICENSE` file in the published package. `files` already listed it, but the file was missing from the
  package directory, so the tarball had none.

- [#809](https://github.com/codefastlabs/codefast/pull/809) [`57209a5`](https://github.com/codefastlabs/codefast/commit/57209a52aa8a9132651a9567ad7608e9c13997e4) Thanks [@thevuong](https://github.com/thevuong)! - Enable `exactOptionalPropertyTypes` for the package. Optional context-value and option types that a provider or hook may
  populate with an explicit `undefined` are now typed `?: T | undefined`, and the external Radix/Sonner call sites that
  forwarded a possibly-undefined prop now omit it when undefined instead of passing it through. Types only — no public API
  or runtime change.
- Updated dependencies [[`37a212b`](https://github.com/codefastlabs/codefast/commit/37a212b4d805588413159e11e872b98db82326bf), [`83cceeb`](https://github.com/codefastlabs/codefast/commit/83cceeb2168e063441125643a83e9555fb2d2048), [`ba04d27`](https://github.com/codefastlabs/codefast/commit/ba04d2703c59a1677f52e6a9fffd0ec202328218), [`ad2f93a`](https://github.com/codefastlabs/codefast/commit/ad2f93a688e99c3ed8be6ceeae9d6cdd6be861bc), [`6cd6a0e`](https://github.com/codefastlabs/codefast/commit/6cd6a0e88f8c004c2e4e646c104d46169f3e86ed)]:
  - @codefast/tailwind-variants@0.7.1

## 0.9.0

### Minor Changes

- [#755](https://github.com/codefastlabs/codefast/pull/755) [`663ff36`](https://github.com/codefastlabs/codefast/commit/663ff36be723b752c6f5d41f175e1c3bfeaf44c4) Thanks [@thevuong](https://github.com/thevuong)! - Harden MessageScroller follow-output and turn anchoring. Follow-bottom now releases on a reader's real upward scroll —
  surviving the autoscroll suppression window and slow sub-pixel drags — drops whenever `autoScroll` turns off, and
  re-arms cleanly after an anchored turn unmounts. A freshly anchored turn holds at the reading line while the reply
  streams, hands off to follow-bottom in a single scroll command once the reply fills the viewport, and the handoff no
  longer false-fires when the viewport itself shrinks (keyboard, resize). ResizeObserver handling coalesces onto one
  shared frame (fixing the "loop completed with undelivered notifications" error) with a synchronous fast path while
  following, so streaming stays glued to the live edge without a one-frame gap. The scroll snapshot from
  `useMessageScrollerScrollable` gains a `following` field (mirrored as a `data-following` attribute) and `end` now always
  reports true geometry; `MessageScrollerButton` derives its quiescence from `end && !following` instead of a masked
  snapshot.

## 0.8.0

### Minor Changes

- [#748](https://github.com/codefastlabs/codefast/pull/748) [`bde6d1b`](https://github.com/codefastlabs/codefast/commit/bde6d1b46f55f65039f8a3c8e062693fe328952a) Thanks [@thevuong](https://github.com/thevuong)! - Move `useLatest` to `@codefast/ui/hooks/use-latest` — the `./lib/message-scroller/utils` subpath is removed — and mirror
  it in a layout effect so same-commit layout effects and MutationObserver callbacks read the fresh value, fixing
  message-scroller auto-follow failing to arm on `autoScroll` flips. Add `@codefast/ui/hooks/use-has-hydrated` for
  SSR-safe hydration gating. `useAnimatedValue` no longer snaps back and replays when `animated` flips back on, and drops
  its per-frame mirror effect. Runtime dependencies (`lucide-react`, `input-otp`, `react-resizable-panels`,
  `react-hook-form`) move to their latest releases, and orphaned `@since 1.0.0-canary` stamps are rewritten to the current
  track.

Releases up to and including 0.7.0 are in [CHANGELOG.archive.md](CHANGELOG.archive.md).
