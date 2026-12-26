---
"@codefast/ui": patch
---

fix(ui): use Radix 1.10, and keep a layer on top of the one it opens in

- An arrow key pressed quickly still checks the next radio.
- A focus that a script moves opens no tooltip.
- `Home` and `End` move the focused thumb of a `Slider`.
- `orientation` on `RadioGroup` and `RadioCards` no longer limits the arrow keys.
