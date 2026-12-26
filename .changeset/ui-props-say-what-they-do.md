---
"@codefast/ui": minor
---

The editor says what each prop does and shows its default, on nearly every part.

- **Breaking:** `RadioGroupItem` and `RadioCardsItem` no longer take `checked` and `required`, which did nothing; set
  `value` and `required` on the group.
- **Breaking:** `MenubarCheckboxItem` and `MenubarRadioItem` no longer take `inset`, which did nothing; remove it, since
  their text is always indented.
- `TooltipProvider` shows the default its `delayDuration` really has, `0`, and `ButtonGroupSeparator` that of its
  `orientation`, `vertical`.
