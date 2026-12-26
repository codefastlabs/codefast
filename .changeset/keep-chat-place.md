---
"@codefast/ui": patch
---

`MessageScroller` keeps a chat in place:

- A reply that replaces "typing", or a message that gets its real id, does not move the view up.
- A reader who moves a little, also by the scrollbar or `Tab`, is not pulled back.
- Every message is laid out, so scrolling up goes all the way in Safari and Firefox.
