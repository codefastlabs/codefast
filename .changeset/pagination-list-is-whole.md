---
"@codefast/ui": patch
---

`usePagination` returns a list you can show as it is, for any `siblingPagesCount`.

- No list is empty, repeats a page, or has an ellipsis where one page fits.
- Page 4 of 10 is `1 2 3 4 5 ••• 10`, instead of `1 ••• 3 4 5 ••• 10`.
- A `currentPage` outside the list counts as the nearest page in it.
