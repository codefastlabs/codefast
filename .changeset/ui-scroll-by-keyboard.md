---
"@codefast/ui": minor
---

The keyboard scrolls long text in `ScrollArea`, `DialogBody`, `AlertDialogBody`, `SheetBody`, `SidebarContent`,
`AttachmentGroup` and `Table`, in Safari and inside dialogs too.

- `ScrollArea` hands `aria-label`, `aria-labelledby`, `role` and `tabIndex` to the part that scrolls.
- `useScrollTabStop` lets the keyboard scroll an element of your own.
- In React Server Components, `Table`, `Attachment` and the dialogs now need a `"use client"` file around them.
