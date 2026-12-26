---
"@codefast/ui": minor
---

`Carousel` and `MessageScroller` keep the keyboard's focus at their ends, and what is on a slide keeps its arrow keys.

- **Breaking:** at an end, `CarouselPrevious` and `CarouselNext` have `aria-disabled`, not `disabled`. `disabled:`
  classes on them → `aria-disabled:`.
- **Breaking:** the arrow keys scroll from those two buttons, or from a focused `Carousel`, not from anywhere inside.
  From controls of your own → scroll through `setApi`.
- **Breaking:** an `onClick` on the two buttons runs before the scrolling, not in its place. To stop the scrolling →
  call `event.preventDefault()` in it.
- `MessageScrollerButton` gives its focus to the list, and `currentAnchorId` names a new turn at once, whatever the
  padding of the content.
