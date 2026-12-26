---
"@codefast/ui": minor
---

`MessageScroller` keeps its place when its size, or that of a message, changes.

- **Breaking:** the scrollbar stays while text comes in, and `data-autoscrolling` is gone. A style of your own with
  `data-autoscrolling:` → remove it.
- With `autoScroll`, what a reader opens in a message stays where they opened it.
- A question near the top stands still while its answer slides in, grows or gets shorter.
- The newest message stays in view when the list gets narrower or lower.
- The list is right in a frame, under a `zoom`, in a dialog that grows in, after "Loading…" and after it was hidden.
