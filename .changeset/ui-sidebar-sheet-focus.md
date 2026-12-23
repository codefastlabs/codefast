---
"@codefast/ui": patch
---

Fix the keyboard in `Sidebar` on a narrow screen.

- The first Escape closes the sheet, also when a `SidebarMenuButton` with a `tooltip` has the focus.
- Closing the sheet gives the focus back to the button that opened it.
- A hidden `tooltip` no longer describes its button to a screen reader.
