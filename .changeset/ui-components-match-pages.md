---
"@codefast/ui": patch
---

Fix components that did less than they promise.

- `Drawer` moves focus inside as it opens, unless `autoFocus={false}`.
- `ItemTitle` cuts to one line, `AvatarGroup` overlaps under right to left, and `ChartContainer` and `NavigationMenu`
  without a viewport fit a phone.
- `InputNumber` ignores letters typed with Shift.
- `SidebarInset` takes `asChild`.
