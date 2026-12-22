---
"@codefast/ui": patch
---

Fix navigation, overlay and layout components.

- `Sheet` and `Drawer` slide from the edge they sit on under right to left.
- `ScrollArea` applies `size`, and an active `NavigationMenuLink` its style.
- `ContextMenu` animates out and portals its submenus.
- `Sidebar` props reach the phone sheet, and `className` only the container.
- `DirectionProvider` accepts `direction` alone.
