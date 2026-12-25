---
"@codefast/ui": patch
---

The types of the chart tooltip and of `Calendar` reach every consumer.

- `ChartTooltipProps` and `ChartTooltipContentProps` resolve under `moduleResolution: "nodenext"`, where they failed to
  compile or, with `skipLibCheck`, accepted any payload.
- The root entry exports `CalendarProps` and `CalendarDayButtonProps`.
