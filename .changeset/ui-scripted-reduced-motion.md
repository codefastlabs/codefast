---
"@codefast/ui": patch
---

More motion stops under `prefers-reduced-motion: reduce`.

- Every smooth scroll of the message scroller jumps, from its button or a command.
- `useAnimatedValue`, and with it the number in `ProgressCircle`, goes straight to its target.
- `scroll-behavior: smooth` is off for the whole page.
