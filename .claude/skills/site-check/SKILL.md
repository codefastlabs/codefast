---
name: site-check
description:
  Measure the production build of a docs site in a headless browser (sideways overflow at ten widths, WCAG faults in
  light and dark, console errors, failed requests, dead anchors, repeated ids) and list only the faults the live site
  does not have. Use after changing a page, a part or the shell of a docs site, before its pull request opens, and as
  the first step of a gate 2 review.
---

# Measure a docs site

A design review should find judgement calls, not what a script can find. [check.js](check.js) serves the build from its
own folder, so there is no server to start or stop and no doubt about which checkout it measured.

## Run it

```bash
pnpm build:packages && pnpm --filter @apps/ui build
node .claude/skills/site-check/check.js ui /components/form/select /api/chart
```

Name the site, then the pages the change touches and one page of each other kind that draws the changed part. With no
page it measures every page of the sitemap, which a small change does not need. It drives the installed Google Chrome.

`--shoot "#related"` also takes a picture of each page with that element in view, at 1440 and 390px, in light and dark;
`--shoot page` takes the whole page. `--out <folder>` says where they go.

## Read the result

- **A listed fault** is one the build has twice and the live site does not have. Fix it before the review; the script
  exits 1 while there is one.
- **Not measured, so not passed** names pages that broke the measurement itself, or that the build does not have. Run
  them again by name.
- **It has too** counts the faults that are already live, and `report.json` names them. An accessibility fault counts as
  live once any live page of the run has it on the same element. They are not this change's, so they go to an issue at
  most.
- **Build again** means a commit is newer than the build.

| Check             | A page fails when                                                                     |
| ----------------- | ------------------------------------------------------------------------------------- |
| Sideways overflow | it is wider than its window at any of ten widths, 320 to 1440px; the element is named |
| Accessibility     | axe finds a WCAG 2.2 A or AA fault, at 1440 or 390px, in light or dark                |
| Errors            | the page throws, logs an error, or a request fails                                    |
| Anchors and ids   | a link names a place the page does not have, or two elements share an id              |

## What it leaves to you

It measures each page as it loads, in Chrome. It does not open a menu, walk the page by keyboard, compare a part with
its board, read the words, or run a server function, which a static server does not have.

For a question it does not ask, write a script of your own and mind two things it handles: a demo sleeps until it is
seen, so scroll to it and wait for React before measuring it; and a color scheme needs its own page load, since a switch
is measured halfway through the transition.
