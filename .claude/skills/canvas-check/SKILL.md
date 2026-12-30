---
name: canvas-check
description:
  Render "Codefast sites" canvas boards locally and run the measurable checks on them (frame fit, overflow, contrast,
  focus after a click, dead anchors, unrendered bindings, needless fades, arrow keys); then prove each fix against its
  decision and try every control by hand. Use before a board goes to design-reviewer, and inside the review to render
  boards.
---

# Check canvas boards before review

A review round should find judgement calls, not defects a script or a grep can find. Three steps, in this order: render
and check, prove each decision, try each control. Only boards that pass all three go to `design-reviewer`.

## 1. Render the boards locally

The claude.ai canvas refuses clicks in the Browser pane and may draw blank, so boards run from a local copy with the
artifact type's own runtime.

1. `list_files` on the canvas, then `read_file` with `paths` for `project/canvas.json`, `project/boards.json`,
   `project/site.css`, `project/ds/**`, `artifact-type/dc-runtime.js`, each board in scope, and every board it imports
   (`dc-import name`), followed until no import is missing.
2. Copy the saved files into a new, empty scratchpad folder under their served paths without `project/`
   (`project/TvHome.dc.html` → `TvHome.dc.html`); `dc-runtime.js` goes in as `support.js`. Copy [check.js](check.js)
   beside them.
3. Serve the folder in the background with [serve.py](serve.py), which turns caching off so an edited board is never
   served stale: `python3 -I .claude/skills/canvas-check/serve.py <folder> <port>`. Stop that process, by its own id,
   when done.

### Adding, moving or resizing a board

`boards.json` lists every board by page and row
([the decision](../../../internal/docs-shell/DECISIONS.md#the-canvas-is-laid-out-from-one-list)). Edit it and the drawn
boards, never `canvas.json` or a file whose comment says it is written from the list, then run [boards.py](boards.py) on
a folder that holds the whole canvas:

```bash
python3 -I .claude/skills/canvas-check/boards.py <folder>
```

A page is drawn from its parts, so a new page type is a row in `PageRecipes`, not a board. A drawn board takes its size
from its `$preview`. A derived one names the board it shows in `of`, with `dark`, `props`, `w` and `h` as it needs. Give
a design its own row as soon as it has a version, and add a new state at the end of that row; each titled section of
`shared` names its `level`. The script refuses a list that breaks the decision's order, names or levels, and says which
board. `--check` writes nothing and fails when a file differs from the list. Publish the changed boards, `boards.json`
and `canvas.json` together, and remove a renamed board's old file in the same publish.

## 2. Run the checks

Open any page of the served folder in the Browser pane, then run in it:

```js
const check = await import("/check.js");
await check.start(["TvHome.dc.html", "TvHomePhone.dc.html"]); // every board in canvas.json when omitted
```

Each board loads in an iframe at its own width and frame height from `canvas.json`. The run outlasts one tool call: read
`check.summary()` until `done` is true. A board fails on:

| Check     | Fails when                                                                                |
| --------- | ----------------------------------------------------------------------------------------- |
| Frame fit | content ends below the board's `h` (a phone wrapper's `overflow: hidden` would clip it)   |
| Overflow  | the page scrolls sideways                                                                 |
| Contrast  | text is under 4.5:1, or 3:1 when large (disabled controls and `data-logotype` are exempt) |
| Focus     | after a control is activated, focus falls to the page or onto a disabled control          |
| Anchors   | an in-page link names an id the board does not have                                       |
| Bindings  | a `{{name}}` the runtime did not fill is left in the text                                 |
| Fades     | a `.scroll-x` strip draws its end fade while nothing lies past the edge                   |
| Overlap   | a block reaches past its parent's edge onto another element (the parent does not clip)    |
| Top edge  | text starts above the board's top edge, so the frame cuts it off                          |
| Arrows    | the arrow keys do not move focus in a radio group or tab list with a roving tabindex      |

A board that draws one screen (an open menu, a dialog, a banner over a page) marks its frame `data-viewport`: the page
under the fold is cut on purpose, and frame fit counts only that frame's edge.

Not every board has a dark one, and no phone board does. Check each board in scope that has a `dark` prop a second time
with its default set to `true`, in a local copy only.

It also lists targets under 24px with no hit area, marking links inside running text; WCAG 2.5.8 exempts those and
passes others by spacing, so judge each. The focus check clicks controls and changes state: `check()` on one board runs
it last, and a frame left open by it is no finding.

## 3. Prove each decision

Before the canvas is updated, every decision of the round becomes one named edit and one command that proves it:

| Decision                        | Proof                                                                   |
| ------------------------------- | ----------------------------------------------------------------------- |
| Drop the cva comparison         | `grep -ci cva TvHome.dc.html` → `0`                                     |
| Examples are `ComponentPreview` | `grep -c 'data-demo=' UiComponentPage.dc.html` equals the example count |

Run them on the local files and list them, with their output, in the round's issue comment. A decision with no proof is
not done.

## 4. Try each control by hand

For every control a fix adds or changes, in the Browser pane: click it; reach it with Tab and activate it with Enter or
Space; Escape for anything that opens; arrow keys for a roving `tabindex` group. Walk every state prop the board's
`data-props` declares. A control that does nothing, or a state the board names but cannot reach, is fixed before review.

## Handing over to review

Pass `design-reviewer` the gate, the canvas link and the boards in scope. On the one re-review, the scope is the boards
with a blocking item and those its fix changed, and the issue that holds the earlier verdict goes with it. Do not pass
the check output or your reading: the reviewer runs this skill itself.
