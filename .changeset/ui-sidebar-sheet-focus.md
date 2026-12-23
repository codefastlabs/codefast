---
"@codefast/ui": patch
---

Fix the keyboard in `Sidebar` on a narrow screen.

- The first Escape closes the sheet. It went to a hidden tooltip when a `SidebarMenuButton` with a `tooltip` had the
  focus.
- Closing the sheet gives the focus back to the button that opened it, not to the top of the page.
- A hidden `tooltip` no longer describes its button to a screen reader.
