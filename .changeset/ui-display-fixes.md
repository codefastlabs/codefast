---
"@codefast/ui": patch
---

Fix feedback and display components.

- `ProgressCircle` `showValue` prints the percentage of the `min` to `max` range, or the `formatValue` text, and
  `animated={false}` stops the ring easing.
- A vertical `Carousel` scrolls with the up and down arrow keys, and `opts.axis` is respected.
- `Spinner` carries a `data-slot`.
- `ChartLegendContent` no longer repeats React keys.
