---
name: site-check
description:
  Open the pages of a docs site's production build in Chrome and fail for each fault a script can tell (sideways
  overflow at ten widths, WCAG faults in light and dark, a focus that does not show, a link that misses its heading, an
  outline that marks another section than the one pressed, a demo that does not start, errors and failed requests), with
  pictures when asked. Use after changing a page, a part or the shell of a docs site, before its pull request opens, and
  as the first step of a gate 2 review.
---

# Check a docs site

A design review should find judgement calls, not what a script can find. CI opens every page of each site that a pull
request reaches; the same command here opens those you name, before the push.

## Run it

```bash
pnpm --filter @apps/ui site-check /components/form/select /api/chart
```

It builds the site first, so it never opens an old build. Name the pages the change touches and one page of each other
kind that draws the changed part. With no page it opens every page of the sitemap, which a small change does not need.
It drives the installed Google Chrome.

`--shoot page` leaves a picture of each page at 1440 and 390px, in light and dark, in `apps/<site>/.site-check`.
`--shoot "#related"` shows the window with that element in view instead. In a review it saves scrolling by hand.

`--serve` checks nothing: it builds the site, serves it as Vercel would and prints the address until it is stopped, for
whoever wants to open a page. The `dev` servers run from source, so what they show says little about the build.

## Read the result

- **A fault** is told once, with what was measured and the pages that have it. It was there at two looks. `main` has
  none, so it is the change's: fix it before the review.
- **"Seen once"** heads what only one of the two looks found. It does not count, but one that keeps coming back is a
  race on the page or in the rule.
- **"The page could not be checked"** says why the look at it broke off. Run it again by name.

The rules are in [`internal/site-check/src/in-page`](../../../internal/site-check/src/in-page), one module for each
subject, and [its decisions](../../../internal/site-check/DECISIONS.md) say what may pass and why. A fault that a person
found and a rule could have gets its rule there, with a page in `tests/e2e/site-check.test.ts` that breaks it.

## What it leaves to you

It looks at each page as it loads, in Chrome, and presses only the links to a heading and the choices of a tab list or a
radio group. It does not open a menu or a dialog, compare a part with its board or read the words.

For a question it does not ask, write a script of your own and mind two things it handles: a demo sleeps until it is
seen, so scroll to it and wait for React before measuring it; and a color scheme needs its own page load, since a switch
is measured halfway through the transition.
