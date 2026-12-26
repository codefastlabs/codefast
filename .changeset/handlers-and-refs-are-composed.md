---
"@codefast/ui": patch
---

A part goes on working when the app listens to the same event or asks for its `ref`: `InputGroupAddon`, `SidebarRail`,
`MessageScroller` and `InputField` lost their own. The app's handler runs first, and `event.preventDefault()` in it
stops the part's own, on `SidebarTrigger` and `MessageScrollerViewport` too. `Carousel` leaves an arrow pressed with a
modifier key to the browser.
