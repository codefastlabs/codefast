---
"@codefast/ui": patch
---

`MessageScroller` lands where it is asked to, also among messages it has not drawn yet.

- A list with long messages opens at the newest one without `autoScroll`, and at the right turn with `last-anchor`.
- `scrollToEnd`, `scrollToMessage` and `MessageScrollerButton` reach their target in one go.
- With `autoScroll`, the button's smooth scroll is no longer cut short.
