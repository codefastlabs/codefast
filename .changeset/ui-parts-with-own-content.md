---
"@codefast/ui": minor
---

`SidebarTrigger`, `CarouselPrevious` and `CarouselNext` draw their own content, and their types say so.

- **Breaking:** they no longer accept `asChild`, which threw, or `children`, which was ignored → remove both. For a
  sidebar control of your own, call `toggleSidebar` from `useSidebar` in a `Button`.
