---
name: other-browsers
description:
  Try a built docs site in the installed Firefox, in Safari's engine and in Safari on a simulated iPhone, with real
  presses, keys and clipboard, away from the screen and without touching the owner's clipboard. Use before the pull
  request of a change that adds or alters what a press, a key, a touch or the clipboard does, and before calling a
  browser untested.
---

# Try a change in the other browsers

`site-check` measures every page in Chrome and leaves other browsers out
([its Non-goals](../../../internal/site-check/DECISIONS.md#charter)). This is for the one thing a change adds: a menu, a
copy, a drag, a focus. A change of words, colors or layout needs none of it.

## Serve the build

```bash
pnpm --filter @apps/hub site-check --serve
```

It builds the site, serves it as Vercel would and prints the address. Run it in the background and stop it, by its own
id, when done.

Every run has a control that must fail, such as a copy without a press. One that passes says that the run proves
nothing.

## Firefox

Playwright drives the installed Firefox. A headless one has a clipboard of its own.

```js
import { createRequire } from "node:module";

const { firefox } = createRequire("<repository>/internal/site-check/package.json")("playwright-core");
const browser = await firefox.launch({ channel: "moz-firefox" });
```

Playwright counts a script of its own as a press, for some seconds. The control waits for that to pass: a `setTimeout`
of 7 seconds in the page, then the copy.

## Safari

[safari.swift](safari.swift) opens the page in the engine of the installed Safari, in a window off the screen, and runs
the steps it is given with real events:

```bash
swiftc -O .claude/skills/other-browsers/safari.swift -o <scratchpad>/safari
<scratchpad>/safari http://localhost:<port>/brand < steps.json
```

| Step                                                | What it does                                                            |
| --------------------------------------------------- | ----------------------------------------------------------------------- |
| `{ "press": "document.querySelector('header a')" }` | Presses the element that the expression gives; `"button": "right"` too  |
| `{ "key": "Escape" }`                               | Types a key: an arrow, `Enter`, `Escape`, `Space` or `Tab`              |
| `{ "read": "document.activeElement.textContent" }`  | Prints what the expression gives                                        |
| `{ "clipboard": "/path/to/mark.svg" }`              | Says whether the program's own clipboard holds that file, and clears it |
| `{ "dark": true }`, `{ "wait": 4 }`                 | Opens the page again in dark, or waits some seconds                     |

It also tells when the browser's own menu opened, and that the real clipboard is untouched. It says nothing of an older
Safari. A link does not take the focus from a mouse in Safari, so after Escape the focus is where it was before.

**What a screen reader is given** is in the program's own accessibility tree: `AXUIElementCreateApplication(getpid())`
with `AXEnhancedUserInterface` and `AXManualAccessibility` set to true. Walk the whole tree once before the press, since
WebKit takes seconds to build it, and a message that stays for a moment is gone by then.

## Safari on a simulated iPhone

[iphone/](iphone) is a test that opens Safari itself and presses like a finger. Copy the folder to the scratchpad, write
the steps in `Try/Try.swift`, then, in the copy:

```bash
xcodegen generate
xcrun simctl create "Codefast try" com.apple.CoreSimulator.SimDeviceType.iPhone-17
xcrun simctl boot <device>
xcodebuild test -project Try.xcodeproj -scheme Try -destination "id=<device>" -derivedDataPath build -resultBundlePath run.xcresult
xcrun simctl pbpaste <device>
xcrun xcresulttool export attachments --path run.xcresult --output-path pictures
xcrun simctl delete <device>
```

The device is one of its own, so the owner's stay as they are, and it is deleted at the end. Its first start loads the
computer for some minutes: run it in the background, with nothing heavy and no timing beside it. For a region,
`simctl spawn <device> defaults write -g AppleLocale vi_VN` and a restart of the device.
