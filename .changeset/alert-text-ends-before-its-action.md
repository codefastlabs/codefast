---
"@codefast/ui": minor
---

The title and the text of an `Alert` end before its `AlertAction`, whatever the width of the action.

- **Breaking:** `AlertAction` stands in a grid column of its own, so it must be a direct child of `Alert`. Classes such
  as `top-3` and `inset-e-3` on it → margins, such as `mt-1` and `me-1`. Drop any padding you gave the `Alert` to keep
  its text clear of the action.
- On a narrow screen, `className="max-sm:-col-end-2 max-sm:row-start-3"` puts a wide action under the text.
