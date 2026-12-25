---
"@codefast/ui": patch
---

A `Sidebar` closed with `collapsible="offcanvas"` takes its buttons out of the Tab order.

- `variant="inset"` makes the page a card beside a sidebar on the right too.
- `SidebarMenuAction` and `SidebarGroupAction` are 24px targets on wide screens.
- Actions and badges sit in the middle of a `size="lg"` row.
- `SidebarSeparator` ends inside the sidebar, and `SidebarMenuSkeleton` shows up in light mode.
