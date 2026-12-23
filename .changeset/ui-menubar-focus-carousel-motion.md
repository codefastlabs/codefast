---
"@codefast/ui": patch
---

- `MenubarTrigger` shows the focus outline when the keyboard reaches it.
- `Carousel` changes slides without the animation under `prefers-reduced-motion: reduce`. An entry for the same query in
  `opts.breakpoints` wins.
