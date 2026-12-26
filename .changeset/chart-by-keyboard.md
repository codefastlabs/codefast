---
"@codefast/ui": patch
---

A chart works by keyboard with a screen reader, and shows a ring while it has the focus.

- At each point the arrow keys reach, a screen reader says what `ChartTooltipContent` shows, and the heading that
  `hideLabel` hides.
- Several series with one `nameKey` give no key error.
- `ChartLegendContent` names a series that `config` leaves out, as the tooltip does.
