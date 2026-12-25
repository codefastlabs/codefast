---
"@codefast/ui": patch
---

An open accordion section grows with its text, and a scroll area takes a max height.

- `AccordionContent` cut off text that wrapped, or that arrived, while the section was open.
- `ScrollArea` with a `max-h-*` ran past it instead of scrolling.
