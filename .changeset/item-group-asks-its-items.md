---
"@codefast/ui": patch
---

A small button in an `Item` leaves the gaps of its `ItemGroup` alone.

- `MessageScroller` keeps the reader's place when older messages come in below a row that stays first, such as a button
  that loads them.
- `SidebarProvider` and `SidebarInset` follow an `inset` `Sidebar` only.
- Outside a `MessageScrollerProvider`, the error names the provider.
