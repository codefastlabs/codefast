# Decisions — `@codefast/ui`

## Charter

**Problem.** Teams building React apps need accessible, typed components they can theme in plain CSS and import one
piece at a time.

**Goals.**

- Take keyboard navigation, focus management and ARIA semantics from Radix UI primitives.
- Export every component, with its prop types, as its own subpath, so a bundle carries only what it imports.
- Theme the whole set with CSS custom properties, light and dark switched without JavaScript.
- Export the hooks, variants and primitives the components are built from.

**Non-goals.**

- Compiling the styles: the stylesheets ship as Tailwind CSS 4 source, and the consumer's Tailwind pipeline compiles
  them.

## A props type takes one of three forms

**Status:** Accepted

**Context.** `interface P extends A, B` checks its members against every base where it is declared — a conflict is
TS2430, or TS2320 between two bases — while `A & B & { … }` intersects them silently: with
`ComponentProps<"select"> & { size?: "default" | "sm" }`, `size` is assignable only from `undefined`, and nothing says
so until a call site fails. TypeScript's performance guide prefers interfaces too, because their type relationships are
cached while an intersection has each constituent checked. But an interface cannot extend a union or a type parameter
(TS2312).

**Decision.** A props type with own members, or with a second base such as a variants type, is an interface extending
its bases; a real conflict is resolved with `Omit` on the losing base. A props type that renames a base and adds nothing
is a type alias, never an interface with one base and an empty body. A props type whose base is a union or a type
parameter is a `type` joined with `&`, with a one-line `//` naming which: `&` is what distributes over a union's members
(DayPicker's props split by `mode`, Radix's single and multiple `ToggleGroup` root) and defers over a type parameter
(the `ScopedProps<P>` helpers).

**Consequences.** A conflicting prop fails where the type is declared. `pnpm cli:audit:props` holds the rule, asking the
type server what each part of an `&` resolves to, so the third form needs no allowlist.

## Tailwind classes stay inline in `className`

**Status:** Accepted

**Context.** A class list held in a variable (`const FOO = "flex gap-3"`) loses editor IntelliSense and class
auto-sorting.

**Decision.** Classes are written inline in `className`. A class set that repeats becomes a reusable component, not a
string constant, and a conditional class goes through `cn()` inline. A CSS effect — a gradient, a mask, a background
size — is a Tailwind arbitrary value (`bg-[radial-gradient(...)]`), not a `style` object.

**Consequences.** Every class is visible to the tooling that sorts and completes it. Reuse happens at the component
level.

## `data-slot` names the component that styles the element

**Status:** Accepted

**Context.** Components select each other by `data-slot` — `AvatarGroup` rings its children through `[data-slot=avatar]`
— so a slot has to survive composition: a wrapper that renames a slot, and a behavior-only part composed onto a child
with `asChild`, must both leave the right name on the element.

**Decision.** Every element a component renders carries a `data-slot` naming the component that styles it, written
before `{...props}` so a slot a wrapper passes wins. A part that adds behavior but no styling — an unstyled Radix
`Trigger`, `Close` or `Anchor` — stamps its slot through `behaviorSlot(slot, props.asChild)`, which omits the key under
`asChild`, so the child keeps its own slot. Upstream shadcn writes a literal `data-slot` on those parts, so a sync
converts it.

**Consequences.** A selector on a slot reaches the element whatever wraps it. `behaviorSlot` is exported from
`@codefast/ui/lib/slot`, so a consumer's own behavior wrapper follows the same rule.

## Physical classes under a side variant stay physical

**Status:** Accepted

**Context.** The package is hardened for right-to-left layouts with logical utilities and `rtl:` overrides, but Radix
resolves a floating element's `side` per reading direction already.

**Decision.** Direction-dependent classes use logical utilities or carry an `rtl:` companion, except physical
`left-`/`right-`/`border-l`/`border-r`/`slide-in-from-*` classes gated behind a `data-[side=…]`, `data-side-left` or
`data-side-right` variant, which stay physical. `Sidebar` is outside the exception: its `data-side` is the caller's
`side`, which nothing resolves, so its side-gated classes are logical, as `Sheet`'s are.

**Consequences.** Converting a floating element's side-gated class to its logical form would flip it twice in a
right-to-left layout. `pnpm cli:audit:tailwind-rtl` reports the genuine gaps and skips the side-gated classes.

## `Drawer` mirrors its direction and keeps physical classes

**Status:** Accepted

**Context.** Vaul slides and drags a drawer along the physical side its `direction` names, whatever the reading
direction. Logical classes on the content would put a side drawer on one edge while Vaul moves it from the other.

**Decision.** `Drawer` swaps `left` and `right` under right to left before Vaul reads `direction`, so
`data-vaul-drawer-direction` always names a physical side. The `left-`/`right-`/`border-l`/`border-r`/`rounded-l-`/
`rounded-r-` classes behind that attribute stay physical.

**Consequences.** `direction="left"` opens from the reading start, as a `left` `Sheet` does. A logical class behind the
attribute would mirror the drawer twice. `pnpm cli:audit:tailwind-rtl` does not know the attribute, so each such class
is on its allowlist in [codefast.config.js](../../codefast.config.js).

## A single `ToggleGroup` checks the item a navigation key focuses

**Status:** Accepted

**Context.** The charter takes keyboard behaviour from Radix, but Radix's `ToggleGroup` with `type="single"` renders
`role="radiogroup"` with `role="radio"` items while its roving focus only moves focus: an arrow key, Home or End leaves
the checked item where it was and hands the tab stop to an unchecked one. The WAI-ARIA radio group pattern, and Radix's
own `RadioGroup` for arrows, check the item a key focuses, and the "Segmented control" spec in the "Codefast sites"
canvas asks for the same: only the checked radio is the tab stop, and "Arrow keys move and check."

**Decision.** `ToggleGroup` adds the radio behaviour on top of Radix for `type="single"` only. Every key Radix's roving
focus moves on — the arrows, Home, End, PageUp and PageDown — checks the item it lands on: the root counts such a key on
`keydown` and queues the count's decrement after the roving-focus move, and an item that receives focus while a move is
pending and is not checked clicks itself. A count rather than a flag, so keys that arrive faster than their moves run
still check where focus ends. The root also holds the single value, controlled or not, so the checked item sets
`tabindex="0"` and every other item `-1` from the first render; with nothing checked, Radix's roving tab stop stays.
`type="multiple"` is a `toolbar`, whose keys only move focus, and keeps Radix's behaviour unchanged.

**Consequences.** Moving through a single group by keyboard calls `onValueChange` once per item it lands on, as a native
radio group does, so the focused item, the checked item and the tab stop stay one item, and Tab lands on the checked
item, as it does on a value the owner changes. Space on the checked item still unchecks it, as before. A disabled item
is skipped by roving focus and never checked.

## Motion a script drives asks for the preference itself

**Status:** Accepted

**Context.** One rule in `motion.css` ends every animation, transition and smooth scroll under
`prefers-reduced-motion: reduce`. A stylesheet cannot reach motion a script drives: Embla moving the slides of
`Carousel`, a `scrollTo` with `behavior: "smooth"` in the message scroller, a number `useAnimatedValue` counts up frame
by frame.

**Decision.** Such motion reads the preference with `#lib/media-query`, where it starts and not in each component above
it, and goes straight to its end state. The preference wins over a prop that asks for motion, `behavior="smooth"` or
`animated`, as the stylesheet's rule wins over a plain utility. `Carousel` states it as an Embla breakpoint, so an entry
for the same query in `opts.breakpoints` replaces it. A library that asks for itself, as Recharts does while
`isAnimationActive` is `"auto"`, is left alone.

**Consequences.** The hook and the commands cover every component built on them, and an app that calls them. A new frame
loop, scripted scroll or animation library needs the same check, and a test with the preference set.

## A part that scrolls is a Tab stop while it holds no other

**Status:** Accepted

**Context.** The arrow keys scroll an element only from inside it. Chrome, Edge and Firefox put a scrolling element that
holds nothing to focus in the Tab order by themselves, and Safari does not. The focus trap of a dialog looks for a tab
index, so in every browser it passes over a body that holds only text, and a long one cannot be read to its end by
keyboard.

**Decision.** `useScrollTabStop` gives such a part `tabIndex={0}` while it overflows and nothing inside it can take the
focus, which is Chrome's own rule. `ScrollArea`, the bodies of `Dialog`, `AlertDialog` and `Sheet`, `SidebarContent`,
`AttachmentGroup` and the container of `Table` use it. A part that has the focus keeps its stop, since taking the stop
away would drop the focus. `ScrollArea` hands its name, its role and a given `tabIndex` to the part that scrolls,
because that is where the keyboard lands.

**Consequences.** A part that holds a control gains no stop, so no list gets longer to tab through. A new part that
scrolls content of its own uses the hook. `Command`, `Select` and the menus do not need it, since the arrow keys move
through their items, nor does the message scroller, which is always a stop. The hook holds state, so in React Server
Components these parts need a client component around them.

## A jump in the message scroller keeps its target until it settles

**Status:** Accepted

**Context.** `MessageScrollerItem` sets `content-visibility: auto`, so the browser sizes a row it has not drawn by an
estimate. A position read from those heights is wrong as soon as the rows at the destination are drawn: a list opened
short of its newest message, and `scrollToMessage` missed the message. Follow mode and the hold on an anchored turn were
right, because both place the view again on every resize.

**Decision.** Every other jump does the same for a short while. It keeps what it aims at, the end or a row and its
alignment, rather than a number of pixels, and aims again on each resize for a fixed number of frames after it arrives.
A smooth scroll is left to travel and is corrected when it stands still. A choice that hangs on a height, as
`last-anchor` does, is made again with the target. The reader ends it at once by wheel, touch, a scroll key or a press
in the view.

**Consequences.** Rows keep the cheap estimate, and no jump has to draw what lies between. The time is fixed rather than
lasting until nothing changes, so a list without `autoScroll` never starts to follow a reply that streams in. A smooth
scroll through rows not drawn before ends with a cut to its target.

## A drawer with snap points is as large as the window

**Status:** Accepted

**Context.** Vaul shows a snap point by moving the drawer off the screen by the rest of the window: by half of it at
`0.5`, whatever the size of the drawer. One as high as its content then shows less than the point names, or nothing.

**Decision.** With `snapPoints`, `DrawerContent` takes the whole window, and a clear border as wide as the part that is
off the screen keeps its parts in the one that shows. The width is `--snap-point-height`, which Vaul sets on the
content. A border and not padding, because apps set padding of their own there. `Drawer` tells `DrawerContent` through a
context, since the attribute Vaul has for it is gone as soon as the drawer starts to close.

**Consequences.** A snap point shows the share of the screen it names, on all four sides. The title, the body that
scrolls and the footer are in view at every point, so nothing waits past the edge, where only a drag could reach it. The
greatest height and width of `DrawerContent` hold for a drawer without snap points only.

## A radio group checks the item every navigation key focuses

**Status:** Accepted

**Context.** Radix's `RadioGroup` checks the item an arrow key focuses, but its roving focus also moves on Home, End,
PageUp and PageDown, and those leave the check where it was and hand the tab stop to an unchecked radio. A single
`ToggleGroup`, which is a radio group too, checks the item that each of these keys lands on
([decision](#a-single-togglegroup-checks-the-item-a-navigation-key-focuses)).

**Decision.** `RadioGroup` and `RadioCards` check the item those four keys focus, through `useRadioNavigation`. It works
as in `ToggleGroup`: the root counts the key until the focus has moved, and an unchecked item that takes the focus in
that time is clicked. The arrows stay with Radix.

**Consequences.** The focused item, the checked item and the tab stop are one item, whichever key moved the focus, and
`onValueChange` runs once for it. A disabled item is skipped and never checked. The hook holds state, so in React Server
Components both groups need a client component around them.

## A dialog gives the focus back to what had it

**Status:** Accepted

**Context.** Radix gives the focus of a closed dialog to its trigger part, and to nothing when there is none. A dialog
is often opened from state: by a shortcut, by a button in a row, or by a menu item, which is gone by the time the dialog
closes. The next Tab then starts at the top of the page, and a screen reader loses its place.

**Decision.** `DialogContent`, `SheetContent`, `AlertDialogContent` and `DrawerContent` note what had the focus as it
enters them, and what stands in for that once it is gone: the button of the menu it was in, or what opened the popover
or the dialog it was in. When they have closed and nothing else has the focus, the first of these that can take it gets
it. A trigger part, and an app's own `onCloseAutoFocus`, win. The note is taken from the focus events, because
`onOpenAutoFocus` does not run for a field with `autoFocus`, and a closing menu hands the focus to its button only after
the dialog has it. `PopoverContent` takes the note too, for a dialog opened from it, and does not give the focus back
itself: a field that opens a popover as it takes the focus would open it again.

**Consequences.** `CommandDialog` and the sidebar's sheet need no code of their own for this. An element that is gone or
disabled takes no focus, so that case stays with the app. Safari does not focus a button that is clicked, so there only
a trigger part gets the focus back after a click. A field that opens a dialog as it takes the focus opens it again, as
with a native `dialog`. The popover passes a handler to Radix, so in React Server Components it needs a client component
around it.

## A toast works over whatever is open

**Status:** Accepted

**Context.** An open dialog turns off presses on everything outside it, closes on one, and takes the focus back from
everywhere else. The toasts are outside every dialog, so a toast that a step in a dialog shows could not be used: a
press on its button did not run the action and closed the dialog, and no key reached it.

**Decision.** `Toaster` makes its region a branch of whatever Radix layer is open, so a press on a toast is not outside,
and keeps presses on for the toasts. When the focus is on its way to them, it mounts an empty focus scope, which pauses
the trap of the dialog until the focus has left them again. The scope is mounted within the focus event itself, before
the trap reads it, and only while something is open. Escape in the toasts is for them alone: the stack collapses, the
focus goes back, and the dialog stays open.

**Consequences.** `Dialog`, `Sheet`, `AlertDialog`, `Drawer`, the popovers and the menus need no code for toasts, and an
app's own Radix dialog gets the same. The focus also goes back when its toast goes and others stay, and a press on a
field takes it there, with nothing open too. A toast that takes the focus as React draws it, such as one with an
`autoFocus` field, gets it only while no dialog is open. The trap starts again a moment after the focus is back.

## A chart shows and says where the keyboard is

**Status:** Accepted

**Context.** Recharts gives the focus to the chart's drawing, or to a slice, a layer or a brush handle inside it. The
arrow keys and the mouse move the same tooltip, and nothing tells the content of the tooltip which of the two it was.
Recharts' own content is an assertive live region: it speaks for the mouse as well, and may interrupt the name of the
chart to say the first point.

**Decision.** `ChartContainer` draws the focus ring around the whole drawing, just inside its edge, while the keyboard's
focus is on it or on anything in it. It also holds a polite live region, in the page before the first point. The region
takes the text of `ChartTooltipContent` as one sentence, once for each point, when a key or the keyboard's focus was the
last thing that reached the chart. The heading that `hideLabel` hides is part of the sentence, since the eye still has
the value on the axis.

**Consequences.** The mouse, new data under a point and another chart with the same `syncId` are silent. A card cannot
clip the ring, and Safari shows it, which draws no outline on a part of an SVG. A brush handle shows a ring of its own
too, in the browsers that draw one there. The region cannot stand in the tooltip: that is hidden before the first point,
so the browser would report a new region and not a change in one. An app that writes its own `content` for the tooltip
adds a live region of its own.

## A command list stays with its highlighted item, and the page stays still

**Status:** Accepted; what is highlighted when results come late is decided in
[The first result has the highlight, whenever it comes](#the-first-result-has-the-highlight-whenever-it-comes)

**Context.** `cmdk` scrolls the highlighted item into view as the list mounts and after each letter, with the browser's
`scrollIntoView`, which moves the page too. It looks for that item before React has drawn the new one. So an inline
`Command` below the fold pulled the page to itself, a long list stayed where the last search had been, and a screen
reader was told of one item while Enter ran another. Of several rows that an app takes away at once, it checks only the
last, so nothing was highlighted and Enter did nothing. All of it is reported upstream
([317](https://github.com/dip/cmdk/issues/317), [389](https://github.com/dip/cmdk/issues/389),
[413](https://github.com/dip/cmdk/issues/413), [426](https://github.com/dip/cmdk/issues/426)) and in no release.

**Decision.** `CommandList` watches its items. After each change it names the highlighted one to the input and to the
list, and scrolls to it inside the `Command` only. While the list mounts and after a letter, its items and headings do
not answer the `scrollIntoView` of `cmdk`. When the highlighted item is gone, `Command` highlights the first one, as
`cmdk` means to, unless the app holds `value`. A copy of `cmdk` in this package would have been a second library to
keep.

**Consequences.** The arrow keys still scroll the page, since the person moves on purpose, and an item under the pointer
stays under it. An app that calls `scrollIntoView` on an item still scrolls to it. `Command` and `CommandList` hold
state, so a server file cannot import them. Once a release of `cmdk` passes the tests of the highlighted item without
this code, the code goes.

## A button that turns itself off keeps the focus or hands it on

**Status:** Accepted

**Context.** The browser takes the focus off an element that becomes `disabled` or `inert` and gives it to nothing. The
keys then stop working in the middle of a task. A carousel's button does this to itself at the last slide, and the
message scroller's at the end of the list.

**Decision.** A button that stays on the screen says it is off with `aria-disabled` and ignores a press, as
`CarouselPrevious` and `CarouselNext` do. Its pointer events stay on: without them, one press too many goes to whatever
lies beneath, and takes the focus along. A button that hides gives its focus to the part it acts on, as
`MessageScrollerButton` gives it to the list. It does so on the press, and only while it has the focus, so an `onClick`
of the caller's can send it elsewhere.

**Consequences.** A carousel's button is a stop of the `Tab` key at the last slide too, and its look there is styled
with `aria-disabled:`, since `disabled:` never matches. The browser decides about the ring on the list, so a press by
mouse draws none. The list draws it inside its own edge, where the frame around it does not cut it off.

## A carousel takes the arrow keys on its own parts only

**Status:** Accepted

**Context.** The arrow keys scroll a carousel, but they also move the caret in a text field, a slider, a radio group and
many other parts that can be on a slide. A list of such parts is never complete. Leaving out the keys that were handled
already is not enough, since the browser's own fields do not say that they handle one.

**Decision.** The keys work on `CarouselPrevious`, on `CarouselNext` and on the `Carousel` element itself. Pressed on
anything else inside, a key belongs to that part. This holds without a list, and also for a popover that a slide opens
and for a carousel on a slide.

**Consequences.** What is on a slide works as it does anywhere else. The arrow keys do not scroll the carousel from a
link or a button on a slide, so the focus never leaves the view together with its slide. Controls of the caller's own,
such as dots, scroll through `setApi`.

## A class that asks about another part names its slot

**Status:** Accepted

**Context.** Many parts write `data-variant` and `data-size`, so the attribute alone does not say whose it is. A message
dropped the indent of its name when anything in it was `ghost`. That was meant for a `ghost` bubble, but a `ghost`
button in the footer did it too, and the name stood out of line with the text.

**Decision.** A `has-` or `group-has-` class that asks for the variant or the size of another part asks for its
`data-slot` as well: `has-[[data-slot=avatar][data-size=sm]]`, not `has-data-[size=sm]`.

**Consequences.** The other things a caller puts inside do not change the layout. The class finds the part by the slot
that [it keeps through composition](#data-slot-names-the-component-that-styles-the-element), so a caller who renames the
slot loses the class too.

## A layer lies on top of the one it opens in

**Status:** Accepted

**Context.** Layers are drawn in the order they have in the page. Radix puts those that open together into the page from
the inside out, so a dialog that asks for a confirmation as it opens covers it. Nobody sees the question, and it holds
the focus and turns off presses on everything else, the dialog included.

**Decision.** Every part that opens a layer renders its portal through `AfterMount`, one commit after the part itself. A
part in another layer mounts with that layer, so its own goes into the page after it. React runs both commits before the
browser draws.

**Consequences.** Dialogs, popovers, menus, selects, tooltips and hover cards can be open in one another from the start,
in an app's own Radix dialog too. `AfterMount` is a client module of its own, so the parts that hold no state stay
usable from React Server Components. A closed layer costs one small render as it mounts. Once Radix keeps the order
itself, `AfterMount` can go.

## The message scroller draws every message

**Status:** Accepted

**Context.** With `content-visibility: auto`, the browser leaves out a message that is out of view and puts an estimate
in the place of its height. When the message is drawn, everything below it moves. Only Chrome keeps the view in place
then: in Firefox and Safari, a turn of the wheel upward moved the view by a part of the way. Chrome, in turn, took a
list opened at its end along to each new message, also without `autoScroll`. The room for a reply was wrong until the
reply was drawn.

**Decision.** `MessageScrollerItem` leaves `content-visibility` alone. Every message is laid out, so its height is right
from the start.

**Consequences.** A thread of hundreds of long messages takes longer to open in Chrome. Such a thread loads its older
messages in parts, which the list is made for. A jump still keeps its target until it settles, because an image can
change the height of a message after the jump has arrived.

## The message scroller goes by places

**Status:** Accepted

**Context.** Chats swap rows: a reply takes the place of "typing", and a message gets its real id, which gives it a new
element. A list that looks for elements it has not seen, or counts its rows, takes these for new turns, or takes an old
question for one. The reader has a place too. The scrollbar, the `Tab` key and a search in the page move the view, but
no event says that the reader did it, so the next words of a reply pulled the view back.

**Decision.** An anchor below the last message that stays is a new turn. An anchor in the place of one that is gone is
the same turn, and stays held if that one was. The list also remembers where it placed a turn or a jump. When the view
moves away from there and the layout has not changed, the reader did it, and the list lets go.

**Consequences.** A row that is no message has no `messageId`, or a message above it does not count as new. When all
rows change at once, nothing tells another chat from a redrawn one, so the app gives the provider a `key`. A scroll by
the app itself lets go of the turn too.

## A field is a group only when it has a name

**Status:** Accepted

**Context.** `Field` had the `group` role, whatever it held. A group without a name tells a screen reader nothing. In a
card, a `FieldLabel` around a `Field`, it did harm: Chrome takes no text from a group when a label names its control, so
the switch or the checkbox had no name there, though Firefox gave it one. Each card had to pass ids to say what its
title already said.

**Decision.** `Field` has the `group` role when it is given an `aria-label` or an `aria-labelledby`, and no role
otherwise. A `role` from the app wins.

**Consequences.** The whole text of a card names its control, the help included. An app that wants the title alone
passes `aria-labelledby`, as on any control. A field of several controls, such as a date in three inputs, is a group
once it has a name, and a `FieldSet` is one through its legend.

## The last to act on a chart has its tooltip

**Status:** Accepted

**Context.** Recharts shows the point under the mouse until the mouse leaves, so the arrow keys do nothing while it
rests on the chart. When the focus comes back to a chart, no tooltip shows until a key is pressed. Both are reported
upstream ([7905](https://github.com/recharts/recharts/issues/7905),
[8257](https://github.com/recharts/recharts/issues/8257)) and in no release. The point is kept in Recharts' own store,
which it can change in any release.

**Decision.** `ChartContainer` sends Recharts the events it answers anyway, and never touches the store. When a key or
the keyboard's focus reaches a chart on which the mouse rests, it sends a `mouseout`. When the tooltip is still hidden a
frame after the focus or an arrow key, it sends `Enter`, which shows the point the keyboard is at. It does so only for
`ChartTooltipContent`, which says whether it shows. What each key does stays with Recharts: in a chart that lies flat,
`←` goes to the next point ([8201](https://github.com/recharts/recharts/issues/8201)), and a swap here would turn round
with the release that puts it right.

**Consequences.** The keys go on from the keyboard's own point, not from the one under the mouse, and the chart's
`onMouseLeave` runs when they take the tooltip. The `Enter` stops at the container, so an app around the chart hears
only the keys of the person, unless it listens in the capture phase. A tooltip with a `content` of the app's own works
as in Recharts. Once Recharts does both itself, the events can go.

## An input number shows the number its app holds

**Status:** Accepted

**Context.** An app that keeps the number itself can refuse one, change it to another, or take it later. `InputNumber`
showed what was typed, while a screen reader named the app's number. The next step went on from the typed one: an app
that keeps 5 was asked for 10 after someone typed 9. After the field was emptied, the last number was still announced.

**Decision.** With `value`, the field shows and announces the app's number once a change is made: after a step, on Enter
and on leaving the field. The next step goes on from that number. A text that someone is still typing stays, and a step
goes on from the text. `undefined` means an empty field once the app has given a number.

**Consequences.** An app that takes a number later shows the old one until then. One that waits for a server sets
`value` at once, and sets it back if the server refuses. `undefined` from the start is a field without `value`, as in
React, so an app that starts empty and refuses the first number still sees it in the field.

## The caller's handler runs first, and can stop the part's own

**Status:** Accepted

**Context.** Many parts need an event or a `ref` for their own work: an addon puts the focus in the field, a rail
toggles the sidebar, a list writes its state on its frame. When a part sets its handler and then spreads the caller's
props, an app that listens to the same event takes the part's work away. The types allow it and nothing fails, so the
part only seems broken.

**Decision.** A part takes the handler or the `ref` out of its props and composes the two, with `composeEventHandlers`
or `useComposedRefs` from `radix-ui/internal`, as Radix does in its own parts. The caller's handler runs first, and
`event.preventDefault()` in it stops the part's own. A handler that a caller must not have is left out of the props type
with `Omit`. `ToggleGroup` and `RadioGroup` go on after a key that was prevented, since Radix itself prevents the keys
that they have to count. A step button of `InputNumber` always stops when it is let go, or it would count by itself.

**Consequences.** `pnpm cli:audit:props` fails on a handler or a `ref` that a spread can replace. It does not see a part
that calls the caller's handler by hand and goes on without a look at `defaultPrevented`. A `ref` that returns a cleanup
function gets it called, and is not called with `null`.

## CSS opens a list from the server in its place

**Status:** Accepted

**Context.** The browser painted a message scroller from the server at its top, and the list went to its newest message
once the script had it. Hiding the list until then leaves an empty box, which stays empty without JavaScript. A script
in the page itself needs a nonce where an app has a strict Content Security Policy. `scroll-initial-target`, which is
made for this, is in Chrome only.

**Decision.** Until the script has the list, its parts carry `data-opening` and the view snaps. All there is to snap to
is a mark in the content: at its end, or, for `last-anchor`, above the last turn, where anchor positioning puts it. It
is a mark for one second only, since a view with a single place to snap to holds the reader there. The script goes by
what CSS can tell: the last turn stands at the reading line, unless the list ends before that.

**Consequences.** Nothing moves when the script comes. A reader who has scrolled by then is taken back to where the list
opens, and rows that come in more than a second after the first paint are followed only then. A browser without anchor
positioning opens `last-anchor` at the end, and the script goes on to the turn. The primitives carry `data-opening` and
`--message-scroller-peek`, and leave the rest to the styles of the app.

## A gesture lets go of the message scroller once the view moves

**Status:** Accepted

**Context.** The list let go of its end at every wheel, touch and scroll key that reached it. Many of them move nothing:
a wheel at the end, a space in a field, an arrow on a radio button, a wheel over a code block. The reader was still at
the end then, and the next words of a reply went out of sight. To go by the view alone is not enough either: a smooth
scroll starts some frames after its key, and words that came in before that took the reader back.

**Decision.** For some frames after a gesture up the list, it stands still: it moves nothing itself and does not start
to follow. A view that moves in that time was moved by the reader, and the list lets go. If it does not move, the list
catches up. A gesture down makes it stand still only while it holds a turn or a jump, since there is no way down from
the end.

**Consequences.** Words that come in right after a gesture that moves nothing show a moment later. `Home` in a field
scrolls the list in some browsers, which counts as any other move. An app that moves the view itself, in the same frame
as new words, is taken back to the end, because the browser tells of the move after the size; `scrollToMessage` and
`scrollToStart` let go first.

## A chart takes its colors from a Recharts theme

**Status:** Accepted

**Context.** Recharts has a color of its own for every part that an app gives none: gray labels, a white brush, black
error bars. Some are hard to read, and in dark mode the white ones are the brightest thing in the chart. It writes the
color of a text inline, where a class of the container does not reach it.

**Decision.** `ChartContainer` hands Recharts a theme made of the palette's variables, unless the app has one around it.
A theme switches off all that Recharts has by default, so classes put back what is not a color: the opacity of an area
and of a reference area. The theme itself holds no opacity, since the app's own colors would take it too. A part that
needs another line than the rest of its kind sets `--chart-line`. A data label leaves its color to CSS with
`revert-layer`, so a class on it wins. Without one it is in the text color, outlined in the color of the page, because
nobody knows the color of the shape under it.

**Consequences.** Whatever an app sets on a part wins. Series without a color take `--chart-1` to `--chart-5` by the
order of their data keys. An `Area` with a `fill` and no `stroke` has no line, and a dot has the color of its line. An
`Area` draws a label at each point as soon as its theme has a style for labels, so that style also says that the label
has no text; this can go with the Recharts release that puts it right.

## A drawer stands above the on-screen keyboard

**Status:** Accepted

**Context.** Vaul moves a drawer above the on-screen keyboard and makes it shorter, but it measures the drawer while
that is still on its way in, and only when the keyboard comes up. At a snap point it also moves the drawer up by the
part that is off the screen, which the clear border already stands for. On a phone the title, the field with the focus
or the footer is then off the screen or under the keyboard.

**Decision.** `DrawerContent` writes how much of the window the keyboard covers to `--keyboard-height`, and CSS takes
the place and the size of the drawer from it, on all four sides. At a snap point the drawer keeps the share of the
screen that the point names, above the keyboard, as far as there is room. The active snap point stays what the app set.
The height is taken from `visualViewport` without a zoom, and what is no larger than a scrollbar does not count.
`repositionInputs={false}` turns this off together with Vaul's own.

**Consequences.** Snap points that name more than the room above the keyboard look the same until it goes. What Vaul
writes inline is the same place without snap points, and counts for nothing with them. A class for `bottom`, `max-h-*`
or `translate` on `DrawerContent` takes the place of this. Vaul is being
[rebuilt](https://github.com/emilkowalski/vaul/pull/662) on another drawer, which can make it needless.

## Two parts point at each other by the ids they have

**Status:** Accepted

**Context.** Radix joins a menu, a panel or a group and what names it by ids that it makes. When the app gives one of
the two an `id`, the other still points at the made one, which nothing has: the menu has no name, and a tab names a
panel that is not there. Radix follows such an `id` in its dialog only.

**Decision.** When the content is in the page, it finds its trigger there and writes the ids that both have to
`aria-labelledby` and `aria-controls`, where these hold an `id` of Radix's making. The `id` is read from the page and
not from the props, because `asChild` often puts it on another element.

**Consequences.** Whatever the app writes to the two attributes stays. The HTML from the server has Radix's ids until
React takes over. A menu, or a panel of an accordion, stays without a name when both parts have an `id` of the app's
own: give the content `aria-labelledby` there. So does an accordion's panel with `forceMount` that starts closed.

## The toasts wait while they have the focus, and let go of it

**Status:** Accepted

**Context.** Sonner gives the focus back to what had it before each time it leaves the toasts, also when the action of a
toast has just opened a dialog that takes it ([805](https://github.com/emilkowalski/sonner/issues/805)). It opens the
stack, which stops the time of the toasts, for the mouse and for its shortcut only: a toast that `Tab` reaches goes from
under the focus. After the shortcut nothing closes the stack when `Tab` leaves it, so the toasts stay for good.

**Decision.** `Toaster` lets the focus go where a script sends it, and back only after `Tab`, `Escape` or the end of the
toast. The stack is open while the keyboard's focus is in it, and closes as the focus leaves. For both it sends Sonner
the mouse events that it answers anyway. A right click ends at once for Sonner, since the menu of a Mac takes the end of
the press ([808](https://github.com/emilkowalski/sonner/issues/808)).

**Consequences.** When nothing had the focus before, it goes from the toasts into the dialog under them and not to the
page behind. Once Sonner does these itself, the events can go.

## A tapped or clicked point gives way to the keys

**Status:** Accepted

**Context.** Recharts shows a tapped point until a pointer acts outside the chart, and with `trigger="click"` a clicked
one for good. The arrow keys then move nothing. The open [change](https://github.com/recharts/recharts/pull/7906) that
lets a key take over from the mouse leaves both out.

**Decision.** When a key or the keyboard's focus reaches a chart after a tap, `ChartContainer` also sends a
`pointermove` to the document, which is what Recharts waits for. `ChartTooltip` is a component of its own around
Recharts' `Tooltip`, which has `trigger="hover"` for as long as the keyboard was the last to act.

**Consequences.** The clicked point is back as soon as the mouse moves over the chart. An app that listens for
`pointermove` on the document gets one that no pointer made, for the first key after a tap.

## A finger acts with its tap, not as it comes down

**Status:** Accepted

**Context.** A finger sends `pointerdown` as it touches the screen, also when it goes on to scroll the page. A part that
acts on this event acts on a scroll: a step button changes the number, and the text beside a field opens the on-screen
keyboard. Safari on a phone sends the events of a mouse after a tap even when the app prevents its `pointerdown`.

**Decision.** A press on what lies beside a field gives the field the focus on `mousedown`, which a finger sends only
for a tap. A step button of `InputNumber` answers the mouse as it comes down, and a finger or a pen with the `click` of
their tap. When they rest on the button, it starts to count after half a second. An app that prevents `onPointerDown` on
an addon keeps the focus where it is on every device, because the part takes note of it.

**Consequences.** The number changes as a finger is lifted, not as it comes down. A press that the app keeps for itself
is prevented in `onPointerDown` or in `onMouseDown`.

## A field waits for the app before it resets

**Status:** Superseded by [A form reset leaves what the app holds](#a-form-reset-leaves-what-the-app-holds)

**Context.** An app can prevent the reset of its form, and the browser then leaves its own fields as they are. React
runs the app's `onReset` at the root of its tree. A field that listens on the form itself comes before that, and cannot
know yet.

**Decision.** `InputNumber` and `InputOTP` act once the event has passed the app, and do nothing when it is prevented. A
value that the app holds is the app's to reset: `onChange` is not called, and the field only drops what someone was
typing.

**Consequences.** An app that holds the number sets it in the form's `onReset`, next to its other values.

## A menu takes the whole tap of a finger

**Status:** Superseded by
[A finger opens and closes a menu with its tap](#a-finger-opens-and-closes-a-menu-with-its-tap)

**Context.** Radix opens `DropdownMenu` and the menus of a `Menubar` as a pointer comes down, and closes a menu or a
`Select` as one comes down beside it. A finger also comes down to scroll the page, so a scroll from the button opens the
menu. A finger that closes a menu gives the page the rest of its tap, which presses what lies under it. The press of
VoiceOver in Safari and Firefox is a `click` alone, which Radix's button leaves unanswered
([1963](https://github.com/radix-ui/primitives/issues/1963)).

**Decision.** The button of a menu answers a finger and a pen with the `click` of their tap, and a `click` alone in the
same way. The mouse opens a menu as it comes down, and every pointer closes one as it comes down. A tap that opens a
menu stays with the button, and a tap that closes a menu or a `Select` ends there: neither reaches a row, a link or a
field that is around the button or under the finger. An app keeps the menu shut by preventing `onPointerDown`, on every
device. Preventing `onClick` does not, since apps do that to keep a link around the button from being followed.

**Consequences.** Radix gets a tap on the button as the press of a mouse, so its own way with a finger does not matter
here. A tap that is over by the time Radix closes the menu needs no end, and gets none. While a menu that is not modal
is open, a tap beside it closes the menu and presses what it is on, as the mouse does.

## The message scroller keeps its place when a size changes

**Status:** Accepted

**Context.** Many things change a size in a chat while the reader stays where they are: the view gets narrower or lower,
an answer slides in or gets shorter, a tool call opens in the last message. With `autoScroll` the last of these took the
button that opened it out of view. The list also measured on the screen, where a `zoom`, a dialog that grows in and a
message in motion show another place than the one to scroll to. And it marked its own scrolling with
`data-autoscrolling`, which hid the scrollbar, so the bar blinked with every word of a slow answer.

**Decision.** A place counts in the pixels that the view scrolls by, and a row in motion has its place from the layout.
The list puts its view right in the very report of a new size, before the browser paints it. What a reader opens in a
message stays where they opened it, and unless it fits below the list, the list follows again only once they are back at
the end. A reader at the end stays there when the view gets smaller. Rows without a `messageId`, such as "Loading…", are
not the first messages, so the list opens in its place when those come. A list that is hidden keeps its place. Nothing
marks the list's own scrolling.

**Consequences.** The list tells what a press opens by `aria-expanded` with `aria-controls`, or by a `summary`, and
follows anything else that grows. A `zoom` belongs on the list or around it, since the room below a turn is wrong for
one on the content alone. A list that is drawn into a second window waits while the window of its script is hidden.

## The keys keep the highlight from a mouse at rest

**Status:** Accepted

**Context.** The mouse and the keys move one highlight in a menu, a `Select` and a `Command`. A key that scrolls a long
list brings another entry under a mouse that rests on it, and the browser says so: each one tells the old entry that it
was left, and Safari also sends the new one a move. Radix and `cmdk` take that for the mouse. So in Safari `End` stopped
halfway and Enter ran the entry under the mouse, and in a `Menubar` every browser lost the highlight. It is reported for
`cmdk` ([51](https://github.com/dip/cmdk/issues/51)).

**Decision.** A mouse counts as at rest from the time a key is pressed in the list, or the list scrolls to its value as
it opens. Until it goes to another place on the screen, is pressed, or its wheel turns, its events move no highlight.
The content of a list prevents them on their way to an entry, since Radix leaves a prevented event alone. `cmdk` does
not, so its items do not get such a move at all.

**Consequences.** It holds for every entry, the buttons that scroll a `Select` among them, and an app's own handlers
still run. An event without `screenX` and `screenY`, as a test sends it, always counts as a move.

## A part asks its element for the window it is in

**Status:** Accepted

**Context.** An app can draw a part into a frame or a second window with `createPortal`: a chat widget, a preview, a
picture-in-picture window. The script stays in the first window, so its `document` is another page, and no element of
the frame is an `instanceof` of its classes. What this package adds to its libraries asked for both. In a frame a
refused form left the focus on a hidden field, a panel lost the name of a trigger with an `id` of its own, and a press
on a field's label took the focus out of the field.

**Decision.** A part asks its element: `ownerDocument` for the page, and `defaultView` of that for the window. It tells
what an element is by `matches` or by what the element can do, never by `instanceof` a class of the browser. A `Sidebar`
hears its shortcut in the window that it is in.

**Consequences.** What has no element to ask goes by the window of the script: `useMediaQuery`, the breakpoint and the
cookie of a `Sidebar`, and Sonner's own hotkey. Only `Drawer` takes a `container`, so a menu, a dialog, a popover, a
`Select` and a tooltip open on the page of the script, also when their button is in a frame.

## The first result has the highlight, whenever it comes

**Status:** Accepted

**Context.** `cmdk` highlights the first item once, as a letter changes the search. An app that asks a server, or draws
its rows with `useDeferredValue`, shows the results after that. So the highlight went to the first of the old rows, and
`cmdk` keeps its value even while the list is empty. Where the results had the same row further down, it was highlighted
there, and Enter opened it instead of the best match. It is reported upstream
([250](https://github.com/dip/cmdk/issues/250), [280](https://github.com/dip/cmdk/issues/280)) and in no release.

**Decision.** After a letter, `Command` highlights the first item each time another one comes first, until a key or the
pointer moves the highlight. From then on the highlight stays with its item. Before a letter it is where `cmdk` or
`defaultValue` puts it, and an app that holds `value` decides for itself.

**Consequences.** While results come in parts, the highlight moves by itself, always to the best one so far. An app that
would rather keep it in place holds `value`.

## A form reset leaves what the app holds

**Status:** Accepted

**Context.** An app can prevent the reset of its form, or set in `onReset` the values that it holds. It does so at the
root of React's tree or in a listener of its own, so a control that listens on the form comes too early. Radix waits for
the app, and then puts a control back to its first value also when the app holds that value. This undoes what the app
has set in `onReset`. It is reported upstream ([4487](https://github.com/radix-ui/primitives/issues/4487)).

**Decision.** Every control answers a reset after the app, and not at all when the app prevents it. A value of its own
goes back to the default, and its handler gets it once. A value that the app holds is the app's to reset: the control
leaves it and calls no handler. What Radix changes in answer to a reset goes no further. A press has an event of its
own, which tells the two apart, so it counts at any time.

**Consequences.** An app that holds a value sets it in the form's `onReset`, next to its other values. The browser puts
the hidden field of a Radix control back by itself, and Radix sets it right a task later. A script that reads the form
before that gets the first value. When the app stops the event on its way to the form, Radix does not hear of it, and
the field keeps the first value until the control changes.

## A finger opens and closes a menu with its tap

**Status:** Accepted

**Context.** Radix opens `DropdownMenu` and the menus of a `Menubar` as a pointer comes down. A finger also comes down
to scroll the page, so a scroll from the button opens the menu. The press of VoiceOver in Safari and Firefox is a
`click` alone, which Radix's button leaves unanswered ([1963](https://github.com/radix-ui/primitives/issues/1963)).
Beside an open menu or `Select`, Radix does tell them apart: it closes as a mouse comes down, and with the `click` of a
finger or a pen.

**Decision.** The button of a menu answers a finger and a pen with the `click` of their tap, and a `click` alone in the
same way. The mouse opens a menu as it comes down. A tap that opens a menu stays with the button, and does not reach a
row or a link around it. An app keeps the menu shut by preventing `onPointerDown`, on every device. Preventing `onClick`
does not, since apps do that to keep a link around the button from being followed. Closing is left to Radix.

**Consequences.** A menu is still open as the `click` of a tap beside it comes, and an open menu keeps every press from
the page, so the tap presses nothing under the finger. A menu that is not modal does not keep them: a tap beside it
closes the menu and presses what it is on, as the mouse does, and a finger that scrolls the page leaves it open.

## A hidden field takes its value from the control

**Status:** Accepted

**Context.** Radix draws a `Checkbox`, a `Switch` and the items of a radio or checkbox group as buttons, each with a
hidden native field beside it that gives the form its value. After Back, or a reload in Firefox, a browser puts the
state that someone left into the fields of a page from a server. It knows the hidden field and not the button, so the
control shows its first value while the form sends the other one.

**Decision.** The value goes one way, from the control to its hidden field. What a browser puts into that field alone is
dropped as React starts, and the browser is asked to pass the field over. After Back and a reload, a control starts from
what the app gives it.

**Consequences.** What someone picked is lost when the browser draws the page anew, while a text in an `Input` is still
there. A control that took the pick over would have to call `onCheckedChange` for a change that nobody makes, and a
`Switch` that saves at once would save it. A form that is sent before the scripts of its page run still sends what the
browser put back.

## Enter on a box sends its form

**Status:** Accepted

**Context.** Enter on a native checkbox, radio or range sends the form, as it does in a text field. Radix draws these as
buttons, which a browser presses with Enter, so it prevents the key and nothing happens. An app can prevent the key in
many places: on the control, around it, or in a listener of its own, as the key goes down or as the browser is about to
press.

**Decision.** Enter on `Checkbox`, on the items and cards of the checkbox and radio groups, and on the thumb of a
`Slider` presses the first button that sends the form. The browser does its part first: it presses the control as it
does every button, and that press becomes one on the button of the form. So it comes after every listener, and not at
all when an app prevents the key. An Enter with which the app moves the focus presses nothing there. One with Alt,
Control or Meta is left to the shortcuts of the app.

**Consequences.** A `Switch` turns with Enter and a `Select` opens. An app that sends the form itself on Enter sends it
twice, as with a native box, until it prevents the key. When the first of these buttons is disabled, the form is not
sent: that is the standard, and Chrome takes the next button instead. Firefox does not send from a native range.

## The thumb of a slider is a button

**Status:** Accepted

**Context.** Radix draws the thumb of a slider as a `span`. A label does not name it and does not lead to it, and it has
no state of its own that says it is disabled.

**Decision.** The thumb is a native `button` with the role of a slider. A lone thumb takes the `id` of the `Slider`, so
a label finds it by `htmlFor`; with several thumbs, or none, the `id` stays with the group. The button belongs to no
form, which would find it beside the hidden field under the same name. The press of the space bar ends there. A press on
the track is kept from a label around the slider, which would give the focus to the first thumb.

**Consequences.** A style or a script that looks for the `id` of a `Slider` finds the thumb and not the root. A press on
a disabled thumb is no `click` for a row around it, as with a native field.

## A form hears each step of a number, and a radio once

**Status:** Accepted

**Context.** An app can save or filter in the `onChange` of its `form`, which hears of every native field. Of an
`InputNumber` it heard only what was typed. The field writes a step, by a key, a button or the wheel, and the text that
a typed number becomes by itself, and a browser reports none of these. Of a radio group the form heard twice. Radix has
each radio that changes report by itself, first the one that lost its mark, and at that moment the form has no value.

**Decision.** `InputNumber` tells the form once the field shows what the app makes of a step or a typed number: as
rounded when the app rounds it, later when the app answers later, and not at all when the app refuses it. A number that
the app sets by itself is not told. Of two radios that change, the one with the mark tells the form.

**Consequences.** A form still hears of a box, a switch, a radio or a slider that the app itself changes, which a native
field never reports. An app can answer a press late, or with another control, so telling its own changes from its
answers is a guess, and a wrong one loses what a person did. An app that must not hear of its own changes listens to the
control instead of the form.

## An input number reads what someone types, and holds what it shows

**Status:** Accepted

**Context.** One language writes `1,234.5` and another `1.234,5`. People type a number their own way, and the number pad
of an iPhone has the separator of its region only. `InputNumber` dropped each separator that groups in its locale, so
`1,5` was 15 in an `en-US` field. It also held decimals that it did not show: the field said 13% and the app had 0.125.

**Decision.** A point or a comma counts for what it can be. One or two digits after the last separator are decimals, and
three digits after each of several are groups. Anything else, such as `1,500`, is read the way of the locale, and in a
format that writes no decimals three digits are always a group. In a text that the format wrote, only a separator that
someone typed can be a decimal one, since `1,24` is what one key leaves of `1,249`. A typed number is rounded to the
decimals that `formatOptions` allows, and that is the number the app gets. When the options set no limit, the field
shows every decimal, but only the start of a long fraction, which an app has worked out.

**Consequences.** Someone who types `1,500` for one and a half into an `en-US` field gets 1500. An app that wants fewer
decimals than people type sets `maximumFractionDigits`. A number that the app gives can be shown rounded, and stays as
it is until someone changes it.

## An input number is one field to the keys and to its form

**Status:** Accepted

**Context.** A native number field is one stop of the Tab key, has the focus after a press on its arrows, and sends
`1249.5` in every language. `InputNumber` was three stops, a press on a step button left the keys without a field, and a
form got the text on the screen, such as `$1,249.50`.

**Decision.** The step buttons are no stop of the Tab key, since the arrow keys do the same in the field. A press by
mouse gives the field the focus. The field that loses it can tell the app what was typed there, and React renders that
before the step, or an app that keeps both numbers in one object would lose the first. A tap neither moves the focus
into the field, which would open the on-screen keyboard, nor takes it out.

`name` on `InputNumber` goes to the field, and the number takes the place of the text as the browser gathers the form. A
hidden field beside it would hold an old number while someone types, or once they have typed before the scripts of the
page run.

**Consequences.** A form that is sent before the scripts run has the text, and so has one in jsdom, which does not tell
that a form is gathered. So does an app that reads `form.elements`. `name` on `InputNumberField` sends the text on
purpose.

## The toasts take light or dark from the class

**Status:** Accepted

**Context.** Sonner keeps its dark colors for an attribute that only a script can set, so `Toaster` has to know what the
page shows. It asked the provider of `@codefast/theme`. That made every app install the package, for the toasts alone,
and stopped a page without the provider. An app that sets the class itself, as `next-themes` does, had to add the
provider all the same, and it took the class away.

**Decision.** `Toaster` asks what the variant `dark:` asks, whether the class `dark` is on an element around it, and
watches those elements for a change. An app still switches with the class alone, and no toast shows before the scripts
run, so none is in the wrong colors at first. The package has no peer for dark mode. Written out again as `dark:`
classes, the colors of Sonner would need no script here either, but they would be a copy to keep in step, and with the
`!important` that they need they would beat the `style` of an app.

**Consequences.** The toasts follow whoever sets the class, on `<html>` or on a part of the page. `theme` on `Toaster`
goes to Sonner as it is, and changes only the colors that are Sonner's own.

## License

Released under the [MIT License](./LICENSE).
