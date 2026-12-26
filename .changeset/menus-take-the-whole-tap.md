---
"@codefast/ui": patch
---

Menus and a finger get along.

- A finger that scrolls the page from the trigger of a `DropdownMenu` or a `Menubar` leaves the menu shut; its tap opens
  it.
- A tap that closes a menu or a `Select` does not press what lies under the finger.
- A `click` alone, which is what VoiceOver sends in Safari and Firefox, opens these menus.
