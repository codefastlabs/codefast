---
"@codefast/ui": patch
---

Four parts do what their props say.

- `style` and `icons` on `Toaster` add to the theme's, so one color or icon can change alone.
- `ProgressCircle` shows no number for `value={null}`.
- `FieldError` shows one message without a list, and nothing for entries without a message.
- A `NavigationMenuViewport` that you place under `viewport={false}` holds the open panel.
