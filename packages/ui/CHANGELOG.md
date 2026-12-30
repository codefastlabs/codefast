# @codefast/ui

## 0.21.0

### Minor Changes

- [#1786](https://github.com/codefastlabs/codefast/pull/1786) `Toaster` follows the class `dark`, whoever sets it, and needs no `AppearanceProvider`.

  - **Breaking:** `@codefast/theme` is no peer dependency any more, so npm does not install it along with this package. An
    app that imports it → `npm install @codefast/theme`.
  - An app that has a dark mode of its own, such as `next-themes`, can take the provider out again.

### Patch Changes

- [#1782](https://github.com/codefastlabs/codefast/pull/1782) A part of a page with the class `dark` draws its lines and scrollbars for dark. They kept the color of the page, so in
  the dark footer of a light page they were nearly white. A `<body>` with the class is dark as well.

- [#1818](https://github.com/codefastlabs/codefast/pull/1818) The package supports Node.js 24.15 and later.

- [#1789](https://github.com/codefastlabs/codefast/pull/1789) `npm fund` and the package's page on npm lead to the sponsor page of the project.

- [#1771](https://github.com/codefastlabs/codefast/pull/1771) The README leads to the package's docs site, `https://<package>.codefastlabs.com`, on its first screen, and `npm docs`
  opens that site.
- Updated dependencies:
  - @codefast/tv@0.14.1

## 0.20.0

### Minor Changes

- [#1758](https://github.com/codefastlabs/codefast/pull/1758) A form reset leaves what the app holds.

  - **Breaking:** in every control, a form reset leaves a value that the app passes as `checked` or `value`, and calls no
    handler. To reset it → set it in the form's `onReset`.
  - An app that prevents the reset in `onReset` keeps every value.
  - A `CheckboxGroup` goes back to the `defaultValue` that it has by then.
  - A finger closes a menu or a `Select` as it is lifted beside it, not as it comes down.
  - The package takes `radix-ui` 1.10.1.

- [#1685](https://github.com/codefastlabs/codefast/pull/1685) `MessageScroller` keeps its place when its size, or that of a message, changes.

  - **Breaking:** the scrollbar stays while text comes in, and `data-autoscrolling` is gone. A style of your own with
    `data-autoscrolling:` → remove it.
  - With `autoScroll`, what a reader opens in a message stays where they opened it.
  - A question near the top stands still while its answer slides in, grows or gets shorter.
  - The newest message stays in view when the list gets narrower or lower.
  - The list is right in a frame, under a `zoom`, in a dialog that grows in, after "Loading…" and after it was hidden.

- [#1765](https://github.com/codefastlabs/codefast/pull/1765) Enter on a box, a radio or a `Slider` sends the form, and a label goes to its `Slider`, as with native fields.

  - **Breaking:** Enter on `Checkbox`, on the items and cards of the checkbox and radio groups and on the thumb of a
    `Slider` presses the first submit button of the form. An app that sends the form itself on Enter → call
    `preventDefault()` there.
  - **Breaking:** the `id` of a `Slider` with one thumb is on the thumb, which is a `button`. A style or a script for that
    `id` → use a `className` or a `data-` attribute.
  - A `Label` with `htmlFor` names the `Slider`, and a press on it focuses the thumb.

- [#1769](https://github.com/codefastlabs/codefast/pull/1769) `InputNumber` takes a `name`, and its form then gets the number, such as `1249.5` for `$1,249.50`. A press on a step
  button with the mouse leaves the focus in the field. A step button in a disabled `fieldset` no longer steps.

  - **Breaking:** the step buttons are no stop of the Tab key, since the arrow keys do the same in the field. For a stop
    on each → use `InputNumberDecrement` and `InputNumberIncrement` with `tabIndex={0}`.

- [#1768](https://github.com/codefastlabs/codefast/pull/1768) `InputNumber` takes a number typed the way of another language: in an `en-US` field `1,5` is 1.5, not 15, and
  `1.500.000` is 1,500,000. `1,500` stays 1,500. With a `min` below zero, a phone shows a keyboard with a minus sign.

  - **Breaking:** the field shows every decimal when `formatOptions` sets no limit, so 0.125 is 12.5% and not 13%. For
    fewer → set `maximumFractionDigits`.
  - **Breaking:** `onChange` gets a typed number rounded to the decimals that the format allows, so 10.005 typed in
    dollars is 10.01. An app that needs more → set `maximumFractionDigits`.

- [#1671](https://github.com/codefastlabs/codefast/pull/1671) `InputNumber` shows the number your app holds, and steps for a screen reader and by the distance of the wheel.

  - **Breaking:** when your app does not take a number from `onChange`, the field goes back to `value`. A `value` that
    only sets the start → `defaultValue`.
  - **Breaking:** your own handler on a step button runs before the step, not in its place. To stop the step → call
    `event.preventDefault()` in it. A `ref` on `InputNumberField` leaves the wheel and the form reset working.
  - **Breaking:** each button of `InputNumberStepper` takes a press 24px tall, past the edge of the field, so
    `InputNumber` does not clip its content. Your own child with a background in a corner → add `rounded-e-[inherit]`.
  - One notch of the wheel is one step, as is the same distance on a trackpad. A number typed before the page is ready is
    kept.

- [#1667](https://github.com/codefastlabs/codefast/pull/1667) A name and an `id` reach the control they are for.

  - **Breaking:** `Field` has the `group` role only with an `aria-label` or `aria-labelledby`, so the text of a card names
    its control in Chrome too. A style or a test that looks for `[role=group]` looks for `[data-slot=field]` instead.
  - A press on `FormLabel` reaches a control that has an `id` of its own.
  - `PopoverTitle` and `PopoverDescription` keep naming and describing the popover when you give them an `id`.
  - `ProgressCircle` takes `role="meter"`, for a level such as how full a disk is.

- [#1680](https://github.com/codefastlabs/codefast/pull/1680) `InputNumber` keeps the focus at a bound, and lets a finger scroll the page from its buttons.

  - **Breaking:** a step button with nothing to do, at its bound or in a read-only field, has `aria-disabled` and not
    `disabled`. A style of your own with `disabled:` → `aria-disabled:`.
  - **Breaking:** a form reset leaves the number of an app that passes `value`, and does not call `onChange`. To reset it
    → set it in the form's `onReset`.
  - A finger steps with a tap or by resting on a button.
  - `InputNumber` takes `style`, `ref` and the other props of a `div`.

### Patch Changes

- [#1766](https://github.com/codefastlabs/codefast/pull/1766) The `onChange` of a `form` hears of each step in an `InputNumber`, by a key, a button or the wheel, and of the text that
  a typed number becomes. Of a pick in a `RadioGroup` or `RadioCards` it hears once, with the value: before, it first
  heard of a group without one.

- [#1762](https://github.com/codefastlabs/codefast/pull/1762) `Checkbox`, `Switch` and the items of the radio and checkbox groups send what they show after Back, and after a reload
  in Firefox. On a page from a server, the browser put the earlier pick into their hidden field alone, so the form sent a
  value that nobody saw.

- [#1764](https://github.com/codefastlabs/codefast/pull/1764) In a disabled `fieldset`, Tab passes over `CheckboxGroup`, `CheckboxCards` and `ToggleGroup`, where it stopped with
  nothing to press. A screen reader is told that a disabled `Slider` is out of use.

- [#1675](https://github.com/codefastlabs/codefast/pull/1675) A `Calendar` with several months shows a day in one of them only; `showOutsideDays` brings the others back.
  `defaultMonth`, `month` and `endMonth` take `undefined`, and the days of a calendar without a `mode` have their full
  size.

- [#1678](https://github.com/codefastlabs/codefast/pull/1678) Every part of a chart that has no color of its own takes one of the palette, in light and dark.

  - Labels, the brush, error bars and reference lines can be read in both modes, and a `fill-*` class on a `Label` works.
  - An `Area` with a `fill` and no `stroke` has no blue line of Recharts' own.

- [#1669](https://github.com/codefastlabs/codefast/pull/1669) The heading of a chart's tooltip is the value on the axis, also a number or a date, and the tooltip follows the last to
  act, keys or mouse.

  - `labelFormatter` gets that number or `Date`, not the series' name.
  - The tooltip shows again when the focus comes back.
  - The arrow keys work while the mouse rests on the chart.

- [#1677](https://github.com/codefastlabs/codefast/pull/1677) A chart's tooltip says each thing once.

  - The heading is the value on the axis with `shared={false}`, in radial bars and over a hidden axis too. It is gone
    where it repeated the only row's name.
  - A number has the `unit` of its series.
  - A year on a scatter chart's axis reads 2021, not 2,021.

- [#1677](https://github.com/codefastlabs/codefast/pull/1677) A `MessageScroller` with `autoScroll` goes on following after a gesture that moves nothing, such as a wheel at the end
  or a space typed in a field of a message. A reader who scrolls up while text comes in fast stays where they went.

- [#1688](https://github.com/codefastlabs/codefast/pull/1688) The trigger of a `Collapsible` points at the content by the `id` you give that, also through `asChild`. Such a content
  stays where a reader opens it in a `MessageScroller` with `autoScroll`.

- [#1701](https://github.com/codefastlabs/codefast/pull/1701) `Enter` on a button or a link in a `Command`, such as a close button beside the field, presses it. It selected the
  highlighted item instead. An `Enter` that is held down selects an item once, and a `CommandDialog` stays inside a low
  window.

- [#1715](https://github.com/codefastlabs/codefast/pull/1715) After a search, `Command` highlights the first result also when your app shows the results later, as one that asks a
  server does. The highlight could stay on an item of the old list, so Enter picked the wrong one.

- [#1700](https://github.com/codefastlabs/codefast/pull/1700) The placeholder of `CommandInput` has the color it has in every other field. In light it was half of the text's, too
  faint for the 4.5:1 contrast that WCAG asks for.

- [#1741](https://github.com/codefastlabs/codefast/pull/1741) A screen reader passes over `CommandSeparator`. Its line stood in the list of results as a `separator`, which a
  `listbox` may not hold.

- [#1679](https://github.com/codefastlabs/codefast/pull/1679) On a phone a `Drawer` stays above the on-screen keyboard, from every side and at every snap point: the title, the field
  with the focus and the footer are in view.

- [#1673](https://github.com/codefastlabs/codefast/pull/1673) A part goes on working when the app listens to the same event or asks for its `ref`: `InputGroupAddon`, `SidebarRail`,
  `MessageScroller` and `InputField` lost their own. The app's handler runs first, and `event.preventDefault()` in it
  stops the part's own, on `SidebarTrigger` and `MessageScrollerViewport` too. `Carousel` leaves an arrow pressed with a
  modifier key to the browser.

- [#1679](https://github.com/codefastlabs/codefast/pull/1679) A menu, a panel and a `SelectGroup` keep their name when what names them has an `id` of your own, also through
  `asChild`, and a tab points at a panel that has one. This holds for `Tabs`, `Accordion`, `NavigationMenu` and all menus.

- [#1679](https://github.com/codefastlabs/codefast/pull/1679) The keyboard goes on from where a press or a toast left it.

  - A dialog that a toast's action opens gets the focus.
  - Toasts wait while the keyboard is on them, then go.
  - Arrow keys move a chart's tooltip after a tap or a click.
  - In Safari, `Tab` goes from a pressed `NavigationMenuTrigger` to the first link.

- [#1690](https://github.com/codefastlabs/codefast/pull/1690) In a long menu, `Select` or `Command`, the highlight stays where the keys put it while the mouse rests on the list. In
  Safari it went to the entry under the mouse, so Enter could pick the wrong one, and in a `Menubar` every browser lost
  it.

- [#1674](https://github.com/codefastlabs/codefast/pull/1674) A `MessageScroller` from the server is at its newest message, or at its last turn with
  `defaultScrollPosition="last-anchor"`, from the first paint and without JavaScript. Before, it showed its top and then
  jumped. `last-anchor` now keeps the peek of `scrollPreviousItemPeek` above a last turn that only just fits the view.

- [#1677](https://github.com/codefastlabs/codefast/pull/1677) A menu with more items than fit in the window scrolls: `MenubarContent`, and the content of a sub menu in `Menubar`,
  `DropdownMenu` and `ContextMenu`. Before, it ran past the edge, where the mouse could not reach the last items.

- [#1683](https://github.com/codefastlabs/codefast/pull/1683) Menus and a finger get along.

  - A finger that scrolls the page from the trigger of a `DropdownMenu` or a `Menubar` leaves the menu shut.
  - A tap that closes a menu or a `Select` does not press what lies under the finger.
  - A `click` alone, which is what VoiceOver sends in Safari and Firefox, opens these menus.

- [#1702](https://github.com/codefastlabs/codefast/pull/1702) Parts that an app draws into a frame or a second window work there as on the page: the focus after a refused form, a
  closed `Drawer` or a toast, the keys of a `Chart` and a `Sidebar`, tabs out of view, and panels whose trigger has an
  `id` of its own.

- [#1680](https://github.com/codefastlabs/codefast/pull/1680) Small faults of fields are gone.

  - A finger that scrolls from an `InputGroupAddon` or a prefix does not open the keyboard; its tap does.
  - A press on the text of a popover opened from a prefix leaves it open.
  - `InputNumber` and `InputOTP` keep their value when your app prevents the form's reset.
  - A server component can draw `Radio` and `InputGroupAddon`.

- [#1679](https://github.com/codefastlabs/codefast/pull/1679) On a Mac, toasts close by themselves also after a right click on one of them.

- [#1679](https://github.com/codefastlabs/codefast/pull/1679) A `Sheet` in a page with `dir="rtl"` slides in from the side it stands on, whatever the page's `lang`.

- [#1675](https://github.com/codefastlabs/codefast/pull/1675) Small faults of look are gone.

  - A checkbox or a card keeps its strength beside a disabled button.
  - A disabled `MenubarTrigger` and an `aria-disabled` `Button` look turned off.
  - A spinner is as large as the icons around it.
  - The focus ring of a table, or of a control in a dialog's body, is whole.

- [#1675](https://github.com/codefastlabs/codefast/pull/1675) A `TabsList` with more tabs than fit scrolls by itself and keeps the active tab in view, and a wide `NavigationMenu`
  panel stays inside the page. A plain class such as `sm:max-w-md` sets the width of a `DrawerContent` from a side.

## 0.19.0

### Minor Changes

- [#1633](https://github.com/codefastlabs/codefast/pull/1633) The title and the text of an `Alert` end before its `AlertAction`, whatever the width of the action.

  - **Breaking:** `AlertAction` stands in a grid column of its own, so it must be a direct child of `Alert`. Classes such
    as `top-3` and `inset-e-3` on it → margins, such as `mt-1` and `me-1`. Drop any padding you gave the `Alert` to keep
    its text clear of the action.
  - On a narrow screen, `className="max-sm:-col-end-2 max-sm:row-start-3"` puts a wide action under the text.

- [#1640](https://github.com/codefastlabs/codefast/pull/1640) `Carousel` and `MessageScroller` keep the keyboard's focus at their ends, and what is on a slide keeps its arrow keys.

  - **Breaking:** at an end, `CarouselPrevious` and `CarouselNext` have `aria-disabled`, not `disabled`. `disabled:`
    classes on them → `aria-disabled:`.
  - **Breaking:** the arrow keys scroll from those two buttons, or from a focused `Carousel`, not from anywhere inside.
    From controls of your own → scroll through `setApi`.
  - **Breaking:** an `onClick` on the two buttons runs before the scrolling, not in its place. To stop the scrolling →
    call `event.preventDefault()` in it.
  - `MessageScrollerButton` gives its focus to the list, and `currentAnchorId` names a new turn at once, whatever the
    padding of the content.

- [#1638](https://github.com/codefastlabs/codefast/pull/1638) A `Command` leaves the page where it is, and Enter runs the item a screen reader names.

  - **Breaking:** in React Server Components, a server file that imports from `@codefast/ui/command` → one that starts
    with `"use client"`. Add that line, or move the command list to a file that has it.
  - The page no longer jumps to an inline `Command` as it mounts or as one types, and a long list opens at its highlighted
    item.
  - The input points at the highlighted item from the start and after each letter, not only after an arrow key.
  - When your app replaces the rows, the first one is highlighted if the highlighted one is gone.

- [#1634](https://github.com/codefastlabs/codefast/pull/1634) A dialog, sheet, alert dialog or drawer gives the focus back to what opened it, with or without a trigger part.

  - **Breaking:** in React Server Components, a server file that renders a `Popover` → one that starts with
    `"use client"`. Add that line, or move the popover to a file that has it.
  - Opened by setting `open`, it gives the focus back to the button or field that had it. Opened from a menu item or a
    popover, it gives it to the button of that menu or popover.
  - `onCloseAutoFocus` with `event.preventDefault()` still sends it elsewhere, so code that did this by hand keeps working
    and can go.
  - A field whose `onFocus` opens a dialog opens it again as it closes. Open it on a click or a key instead.

- [#1626](https://github.com/codefastlabs/codefast/pull/1626) A control in a `Form` keeps its focus ring, has a name and shows its error.

  - **Breaking:** `data-slot="form-control"` → the control's own slot, such as `data-slot="input"`; update any selector on
    it.
  - `InputPassword`, `InputSearch`, `InputGroupInput` and `InputGroupTextarea` show their focus ring in a `FormControl`.
  - `FormLabel` names a `RadioGroup`, `RadioCards`, `CheckboxGroup`, `CheckboxCards`, `ToggleGroup` or `Slider`.
  - `aria-invalid` on `InputOTP`, `Slider`, or the root of radios or checkboxes shows on each slot, thumb or item.

- [#1626](https://github.com/codefastlabs/codefast/pull/1626) A pasted `123-456` or `123 456` fills the six slots of an `InputOTP`, instead of losing its last digit.

  - **Breaking:** a paste drops spaces and dashes, before your `onPaste` runs. For a code that has them, pass
    `pasteTransformer={(text) => text}`.
  - A class on `InputOTPSeparator` adds to its own classes, instead of replacing them.
  - The editor says what `maxLength`, `value`, `onChange`, `onComplete`, `pattern` and `pasteTransformer` do.

- [#1660](https://github.com/codefastlabs/codefast/pull/1660) **Breaking:** the package needs Node.js 26 or later. It is not tested on Node.js 24.

  An app in the browser meets this only where it builds, tests or renders on a server.

- [#1632](https://github.com/codefastlabs/codefast/pull/1632) A popover is named by its title, the arrow of a popup continues its panel's border, and a disabled menu item always
  looks disabled.

  - **Breaking:** `PopoverTitle` is an `h2` instead of a `div`, and `PopoverTitle` and `PopoverDescription` throw outside
    a `Popover`; use an element of your own there.
  - `PopoverTitle` names the popover for screen readers, and `PopoverDescription` describes it.
  - The arrows of `Popover`, `HoverCard`, `DropdownMenu`, `ContextMenu` and `Menubar` leave no gap in the border and keep
    off the rounded corners.
  - A disabled `MenubarCheckboxItem`, and a disabled sub trigger in any menu, fades like the other items.

- [#1633](https://github.com/codefastlabs/codefast/pull/1633) In `RadioGroup` and `RadioCards`, Home, End, Page Up and Page Down check the radio they move to, as the arrow keys do.

  - **Breaking:** in React Server Components, a server file that renders either group → one that starts with
    `"use client"`. Add that line, or move the group to a file that has it.

- [#1648](https://github.com/codefastlabs/codefast/pull/1648) - **Breaking:** the package needs React 19.2 or later. `Sidebar` and `Command` call `useEffectEvent`, which React has
  from that release on, so with 19.0 or 19.1 they did not work. Update `react` and `react-dom`; the rest of your app
  needs no change for it.

- [#1626](https://github.com/codefastlabs/codefast/pull/1626) A `required` `CheckboxGroup` or `CheckboxCards` holds its form back until one item is checked, not until all are.

  - **Breaking:** `onValueChange` `(value?: Array<string>) => void` → `(value: Array<string>) => void`. Your handlers
    still fit, and a plain `useState` setter does too; code that calls it with no argument must pass `[]`.
  - To ask for every item, set `required` on each one.
  - A form reset puts the group back to the value it started with.

- [#1635](https://github.com/codefastlabs/codefast/pull/1635) A toast can be used while a dialog, sheet, drawer, popover or menu is open under it.

  - A press on its button runs the action, and what is under it stays open. `Alt` + `T` reaches it.
  - Escape in the toasts gives the focus back.
  - The focus shows on dark toasts.
  - `className` and `toastOptions` on `Toaster` add to its classes.

- [#1631](https://github.com/codefastlabs/codefast/pull/1631) Long drawers and sheets stay on the screen and scroll.

  - `DrawerBody` is new: it scrolls between the header and the footer.
  - A sheet from the top or the bottom stops at 80% of the screen.
  - A drawer with `snapPoints` shows the share of the screen each one names, its footer included.
  - `DrawerProps` lists its props with their defaults.

- [#1630](https://github.com/codefastlabs/codefast/pull/1630) The editor says what each prop does and shows its default, on nearly every part.

  - **Breaking:** `RadioGroupItem` and `RadioCardsItem` no longer take `checked` and `required`, which did nothing; set
    `value` and `required` on the group.
  - **Breaking:** `MenubarCheckboxItem` and `MenubarRadioItem` no longer take `inset`, which did nothing; remove it, since
    their text is always indented.
  - `TooltipProvider` shows the default its `delayDuration` really has, `0`, and `ButtonGroupSeparator` that of its
    `orientation`, `vertical`.

### Patch Changes

- [#1637](https://github.com/codefastlabs/codefast/pull/1637) `Calendar` keeps its day buttons when it renders again, so a click or the focus on a day is not lost.

- [#1636](https://github.com/codefastlabs/codefast/pull/1636) A chart works by keyboard with a screen reader, and shows a ring while it has the focus.

  - At each point the arrow keys reach, a screen reader says what `ChartTooltipContent` shows, and the heading that
    `hideLabel` hides.
  - Several series with one `nameKey` give no key error.
  - `ChartLegendContent` names a series that `config` leaves out, as the tooltip does.

- [#1640](https://github.com/codefastlabs/codefast/pull/1640) Chat parts, avatars and badges look right together.

  - In a `Message`, the name stays in line with the text, the `AvatarBadge` whole, and a short bubble of a `BubbleGroup`
    on one line.
  - The media fills a small vertical `Attachment`.
  - `AvatarGroup` overlaps less below `lg`, so initials stay readable.
  - A `Spinner` in a `Badge` is icon-sized.

- [#1637](https://github.com/codefastlabs/codefast/pull/1637) The editor says what each prop of `CheckboxGroup` and `CheckboxCards` does in the words it uses for `RadioGroup`, and
  shows the default of `defaultChecked` on `Switch`.

- [#1632](https://github.com/codefastlabs/codefast/pull/1632) `inset={false}` on a menu part and `data-invalid={false}` on a `Label` look the same as leaving them out.

  - The preset's `data-inset:`, `data-invalid:`, `data-placeholder:` and `data-autoscrolling:` variants skip an attribute
    that is `false`, in your own classes too.

- [#1633](https://github.com/codefastlabs/codefast/pull/1633) Forms show an error on more controls, and tell it to a screen reader.

  - `aria-invalid` on `ToggleGroup`, `Toggle` or `InputNumber` draws the control in the destructive color.
  - A checked, invalid `Radio` keeps its fill.
  - The item that a refused form points at shows its focus ring.
  - `FormDescription` and `FormMessage` with an `id` of their own describe the control.

- [#1632](https://github.com/codefastlabs/codefast/pull/1632) An `InputGroup` looks disabled only when its control is, not when a button in it is.

  - A control of your own needs `data-slot="input-group-control"` for that, as for the focus ring.
  - A link, a select or a label in an `InputGroupAddon` keeps the press and the focus.
  - A press in a popover opened from an addon leaves it open.

- [#1633](https://github.com/codefastlabs/codefast/pull/1633) A whole code pasted into `InputOTP` takes the place of the one that is there.

  - `onComplete` runs for the new code too, and each time a changed code fills every slot.
  - `defaultValue` fills the slots without an error from React.
  - A form reset puts the code back to `defaultValue`, or empties the slots.

- [#1649](https://github.com/codefastlabs/codefast/pull/1649) A small button in an `Item` leaves the gaps of its `ItemGroup` alone.

  - `MessageScroller` keeps the reader's place when older messages come in below a row that stays first, such as a button
    that loads them.
  - `SidebarProvider` and `SidebarInset` follow an `inset` `Sidebar` only.
  - Outside a `MessageScrollerProvider`, the error names the provider.

- [#1651](https://github.com/codefastlabs/codefast/pull/1651) `MessageScroller` keeps a chat in place:

  - A reply that replaces "typing", or a message that gets its real id, does not move the view up.
  - A reader who moves a little, also by the scrollbar or `Tab`, is not pulled back.
  - Every message is laid out, so scrolling up goes all the way in Safari and Firefox.

- [#1642](https://github.com/codefastlabs/codefast/pull/1642) The editor says what `value`, `defaultValue`, `onValueChange`, `orientation` and `activationMode` of `Tabs` and
  `asChild` of `NavigationMenuLink` do, in the words it uses for the other parts.

- [#1645](https://github.com/codefastlabs/codefast/pull/1645) The editor says what `shouldFilter`, `vimBindings` and `loop` of `Command` do and which value each starts with, what the
  props of `CommandItem` are for, and when a dialog, a sheet or a drawer calls `onInteractOutside`, `onOpenAutoFocus` and
  `onCloseAutoFocus`.

- [#1632](https://github.com/codefastlabs/codefast/pull/1632) `usePagination` returns a list you can show as it is, for any `siblingPagesCount`.

  - No list is empty, repeats a page, or has an ellipsis where one page fits.
  - Page 4 of 10 is `1 2 3 4 5 ••• 10`, instead of `1 ••• 3 4 5 ••• 10`.
  - A `currentPage` outside the list counts as the nearest page in it.

- [#1641](https://github.com/codefastlabs/codefast/pull/1641) The editor says how wide each `size` of `ProgressCircle` is, and what its `aria-label` is for.

- [#1643](https://github.com/codefastlabs/codefast/pull/1643) fix(ui): use Radix 1.10, and keep a layer on top of the one it opens in

  - An arrow key pressed quickly still checks the next radio.
  - A focus that a script moves opens no tooltip.
  - `Home` and `End` move the focused thumb of a `Slider`.
  - `orientation` on `RadioGroup` and `RadioCards` no longer limits the arrow keys.

- [#1646](https://github.com/codefastlabs/codefast/pull/1646) When the browser refuses a form, the focus goes to the control people see. Space then checks a `Checkbox`, a `Switch`, a
  radio or a card, and opens a `Select`. Before, it changed only a hidden input, so a box that looked empty was sent as
  checked.

- [#1639](https://github.com/codefastlabs/codefast/pull/1639) The editor says how big a step of `spacing` on `ToggleGroup` is, and how wide a `FieldGroup` has to be before a
  `responsive` `Field` puts its label beside the control.

- [#1662](https://github.com/codefastlabs/codefast/pull/1662) `tw-animate-css` moves to 1.5, since its earlier versions are no longer maintained. A layer no longer gets
  `filter: blur(0)` while it opens and closes.

- [#1627](https://github.com/codefastlabs/codefast/pull/1627) `InputNumber` keeps an amount until someone changes it, in every locale.

  - Leaving a field untouched changes nothing, and any part of its text can be typed again.
  - A step keeps the decimals: `$9.99` goes to `$10.99`.
  - Only the main mouse button steps, and only a vertical wheel move.
  - `prefix`, `suffix` and the spinner have padding, so drop your own.

- [#1633](https://github.com/codefastlabs/codefast/pull/1633) Six parts are laid out as they should be.

  - A `Button` keeps its width while the `Spinner` around its icon and text loads.
  - `Calendar` with `navLayout="around"` has a button on each side of the title.
  - `Item` with `size="sm"` is a few pixels smaller than `default`.
  - `ButtonGroupText` joins its neighbours, a long `Breadcrumb` name wraps, and `AttachmentGroup` cuts no focus ring.

- [#1633](https://github.com/codefastlabs/codefast/pull/1633) Four parts do what their props say.

  - `style` and `icons` on `Toaster` add to the theme's, so one color or icon can change alone.
  - `ProgressCircle` shows no number for `value={null}`.
  - `FieldError` shows one message without a list, and nothing for entries without a message.
  - A `NavigationMenuViewport` that you place under `viewport={false}` holds the open panel.

- Updated dependencies:
  - @codefast/theme@0.14.0
  - @codefast/tv@0.14.0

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
