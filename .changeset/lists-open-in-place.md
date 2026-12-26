---
"@codefast/ui": patch
---

A `MessageScroller` from the server is at its newest message, or at its last turn with
`defaultScrollPosition="last-anchor"`, from the first paint and without JavaScript. Before, it showed its top and then
jumped. `last-anchor` now keeps the peek of `scrollPreviousItemPeek` above a last turn that only just fits the view.
