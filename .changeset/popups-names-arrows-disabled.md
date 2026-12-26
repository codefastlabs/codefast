---
"@codefast/ui": minor
---

A popover is named by its title, the arrow of a popup continues its panel's border, and a disabled menu item always
looks disabled.

- **Breaking:** `PopoverTitle` is an `h2` instead of a `div`, and `PopoverTitle` and `PopoverDescription` throw outside
  a `Popover`; use an element of your own there.
- `PopoverTitle` names the popover for screen readers, and `PopoverDescription` describes it.
- The arrows of `Popover`, `HoverCard`, `DropdownMenu`, `ContextMenu` and `Menubar` leave no gap in the border and keep
  off the rounded corners.
- A disabled `MenubarCheckboxItem`, and a disabled sub trigger in any menu, fades like the other items.
