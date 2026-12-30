/** Opens a small built site in Chrome: a sound page, and for each rule a page that breaks it by one change. */

import { mkdirSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";

import type { PageReport } from "#page-report";
import { checkSite } from "#site-check";
import { buildSite, QUESTION, ROUTES, SOUND_PAGE } from "#tests/support/built-site";

interface FaultyPage {
  /** What sets it apart from the sound page: these words, and what stands in their place. */
  readonly change: readonly [from: string, to: string];
  readonly faults: ReadonlyArray<string>;
}

const FAULTY: Readonly<Record<string, FaultyPage>> = {
  "/box-that-only-says-so": {
    change: [
      "<p>A paragraph of the demo's own</p>",
      '<div class="scrolls" role="region" aria-label="Values, scrolls sideways" tabindex="0">Few</div>',
    ],
    faults: ['a box of a demo says that it scrolls, and does not: div.scrolls "Values, scrolls sideways"'],
  },
  "/box-without-a-name": {
    change: ['<div class="scrolls" role="region" aria-label="Code" tabindex="0">', '<div class="scrolls">'],
    faults: ['Tab stops at a box without a role and a name: div.scrolls "const code = 1;"'],
  },
  "/box-without-need": {
    change: ['<pre class="wide">', "<pre>"],
    faults: ['Tab stops at a box with nothing to scroll: div.scrolls "Code"'],
  },
  "/cards-too-wide": {
    change: ["<td>Value</td>", '<td><a href="/other" style="display: block; width: 700px">Value</a></td>'],
    faults: [`a table's cards are wider than the screen: "Values"`],
  },
  "/choice-that-moves": {
    change: [
      "<legend>Size</legend>",
      `<legend>Size</legend><p id="note">Above</p><script>note.parentElement.onchange = () => note.remove();</script>`,
    ],
    faults: ['a choice moves as it is pressed: "Large"'],
  },
  "/dead-link": {
    change: ['<a href="/other">a link</a>', '<a href="#nowhere">a link</a>'],
    faults: ["a link leads nowhere: #nowhere"],
  },
  "/demo-that-sleeps": {
    change: [
      "</body>",
      `<script>for (const element of document.querySelectorAll("[data-demo=size] *")) delete element.__reactFiber$fake;</script></body>`,
    ],
    faults: ["a demo does not start: size"],
  },
  "/demo-without-size": {
    change: ['<div data-demo="size"><div><fieldset>', '<div data-demo="size"><div><fieldset hidden>'],
    faults: ["a demo has no size: size"],
  },
  "/error-in-the-console": {
    change: ["</body>", `<script>console.error("Not good");</script></body>`],
    faults: ["the page logs an error: Not good"],
  },
  "/faint-label": {
    change: ['<button id="off" type="button" disabled>', '<button id="off" type="button">'],
    faults: ['color-contrast: <label for="off" style="color: #aaa">Off</label>'],
  },
  "/faint-in-the-dark": {
    change: ["<p>Words", '<p style="color: #555">Words'],
    faults: ['color-contrast: <p style="color: #555">Words with <a href="/other">a link</a>.</p>'],
  },
  "/faint-text-like-a-logo": {
    change: ["<span data-logotype style", "<span style"],
    faults: ['color-contrast: <span style="color: #aaa">logo</span>'],
  },
  "/focus-unseen": {
    change: ['<a href="/other">a link</a>', '<a href="/other" style="outline: none">a link</a>'],
    faults: ['the focus does not show: a "a link"'],
  },
  "/heading-under-the-header": {
    change: ['<h2 id="last">', '<h2 id="last" style="scroll-margin: 0">'],
    faults: [
      "a link to #last ends at another place",
      "the address with #last ends at another place",
      "a phone's link to #last ends at another place",
    ],
  },
  "/heading-skipped": {
    change: ['<h2 id="last">Last</h2>', '<h4 id="last" style="scroll-margin: 80px">Last</h4>'],
    faults: ['heading-order: <h4 id="last" style="scroll-margin: 80px">Last</h4>'],
  },
  "/hidden-control": {
    change: ['<div aria-hidden="true" data-aria-hidden="true">', '<div aria-hidden="true">'],
    faults: ['aria-hidden-focus: <div aria-hidden="true"><button type="button">Behind the menu</button></div>'],
  },
  "/hidden-stop": {
    change: ['<div data-slot="navigation-menu">', "<div>"],
    faults: ['aria-hidden-focus: <span aria-hidden="true" tabindex="0"></span>'],
  },
  "/id-twice": {
    change: ['<p class="tall">Another', '<p class="tall" id="first">Another'],
    faults: ["an id is used twice: first"],
  },
  "/list-without-a-role": {
    change: ['<ul role="list"', "<ul"],
    faults: ["a list without bullets has no role"],
  },
  "/missing-file": {
    change: ["<p>Words", '<p><img alt="A drawing" src="/assets/missing.png">Words'],
    faults: ["a request fails: 404 for /assets/missing.png"],
  },
  "/name-unlike-the-label": {
    change: ['<a href="/other">a link</a>', '<a href="/other" aria-label="The other page">a link</a>'],
    faults: ['label-content-name-mismatch: <a href="/other" aria-label="The other page">a link</a>'],
  },
  "/number-beside-its-line": {
    change: ['<div data-slot="steps">', '<div data-slot="steps" style="padding-left: 29px">'],
    faults: ["the number of a step stands beside its line"],
  },
  "/number-that-is-gone": {
    change: ["</head>", "<style>[data-slot=steps] h3::before { all: unset !important; }</style></head>"],
    faults: ["the number of a step stands beside its line"],
  },
  "/outline-above-the-window": {
    change: ["</head>", "<style>[data-slot=popover-content] { inset-block: -9px auto !important; }</style></head>"],
    faults: ["the open outline runs past the window"],
  },
  "/outline-below-the-window": {
    change: [
      "</head>",
      "<style>[data-slot=popover-content] { inset-block: 0 auto !important; height: 1000px; }</style></head>",
    ],
    faults: ["the open outline runs past the window"],
  },
  "/outline-that-marks-another": {
    change: [
      "</body>",
      `<script>const [first, last] = document.querySelectorAll("aside a"); addEventListener("hashchange", () => { first.ariaCurrent = "location"; last.ariaCurrent = null; });</script></body>`,
    ],
    faults: ["the outline does not mark the entry that was pressed"],
  },
  "/outline-without-a-button": {
    change: ['<button class="phone" type="button">On this page</button>', ""],
    faults: [`a phone has no button for the outline, "On this page"`],
  },
  "/picture-without-words": {
    change: ["<p>Words", '<p><img src="data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA=">Words'],
    faults: ['image-alt: <img src="data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA=">'],
  },
  "/ring-that-is-cut": {
    change: [
      '<a href="/other">a link</a>',
      '<span style="display: block; overflow: hidden"><a href="/other">a link</a></span>',
    ],
    faults: ['a focus ring is cut at the left, by span "a link"'],
  },
  "/slash-without-a-redirect": {
    change: ["<p>Words", "<p>Some words"],
    faults: ["the address with a slash at its end does not lead to the page"],
  },
  "/style-in-a-demo": {
    change: ["</head>", "<style>.docs-prose p { color: inherit; }</style></head>"],
    faults: ["a style of the page reaches into a demo: .docs-prose p"],
  },
  "/throws": {
    change: ["</body>", `<script>throw new Error("Broken");</script></body>`],
    faults: ["the page throws: Broken"],
  },
  "/too-wide": {
    change: ["<p>Words", '<p style="width: 500px">Words'],
    faults: ['the page scrolls sideways, by p "Words with a link."'],
  },
  "/two-pages-marked": {
    change: [
      '<a href="/">Home</a> <a href="/other">Other</a>',
      '<a href="/two-pages-marked" aria-current="page">Here</a> <a href="/two-pages-marked" aria-current="page">Too</a>',
    ],
    faults: ['"Main" marks several links as the current page'],
  },
  "/wrong-page-marked": {
    change: ['<a href="/other">Other</a>', '<a href="/other" aria-current="page">Other</a>'],
    faults: ['"Main" marks another page as the current one'],
  },
};

const apps: Array<string> = [];
let reports: ReadonlyArray<PageReport> = [];

/** A built site of the tests' own, and the folder of its build. */
function outputOf(site: Parameters<typeof buildSite>[0]): string {
  const app = buildSite(site);

  apps.push(app);

  return path.join(app, ".vercel/output");
}

function pageOf({ change: [from, to] }: FaultyPage): string {
  const parts = SOUND_PAGE.split(from);

  if (parts.length !== 2) {
    throw new Error(`"${from}" does not stand once in the sound page`);
  }

  return parts.join(to);
}

function namesOf(found: ReadonlyArray<PageReport>): ReadonlySet<string> {
  return new Set(found.flatMap(({ faults }) => faults.map(({ name }) => name)));
}

function faultsOn(pathname: string): ReadonlySet<string> {
  return namesOf(reports.filter((report) => report.pathname === pathname));
}

afterAll(() => {
  for (const app of apps) {
    rmSync(app, { force: true, recursive: true });
  }
});

describe("a page", () => {
  beforeAll(async () => {
    reports = await checkSite({
      output: outputOf({
        pages: Object.fromEntries(Object.entries(FAULTY).map(([pathname, page]) => [pathname, pageOf(page)])),
        routes: [{ src: "/slash-without-a-redirect/", status: 404 }, ...ROUTES],
      }),
    });
  }, 120_000);

  test.each(["/", "/no-such-page"])("at %s without a fault passes", (pathname) => {
    expect(faultsOn(pathname)).toEqual(new Set());
  });

  test.each(Object.entries(FAULTY))("at %s fails for its own fault alone", (pathname, { faults }) => {
    expect(faultsOn(pathname)).toEqual(new Set(faults));
  });
});

describe.concurrent("a site", () => {
  test("fails for a fault that was there twice, and not for one that a second look does not find", async () => {
    // The first look opens the page twice.
    const output = outputOf({
      pages: {
        "/busy": SOUND_PAGE.replace("</body>", '<script src="/busy.js"></script></body>'),
        "/gone": "",
      },
      server: `if (pathname === "/busy.js") {
        globalThis.asked = (globalThis.asked ?? 0) + 1;

        return new Response("", { headers: { "content-type": "text/javascript" }, status: asked > 2 ? 200 : 503 });
      }`,
    });

    rmSync(path.join(output, "static/gone"), { recursive: true });

    const found = await checkSite({ output, pages: ["/busy", "/gone"] });

    expect(namesOf(found)).toEqual(new Set(["the page answers 404, not 200"]));
    expect(found.flatMap(({ seenOnce = [] }) => seenOnce.map(({ name }) => name))).toContain(
      "a request fails: 503 for /busy.js",
    );
  }, 60_000);

  test("fails for a page that React does not take over, and tells what the page threw", async () => {
    const page = SOUND_PAGE.replace('<script src="/site.js"></script>', '<script>throw new Error("Broken");</script>');
    const [report] = await checkSite({ output: outputOf({ pages: { "/still": page } }), pages: ["/still"] });

    expect(report?.faults).toEqual([
      { detail: "", name: "the page throws: Broken" },
      { detail: "", name: "the page could not be checked: React has not taken it over" },
    ]);
    expect(report?.isComplete).toBe(false);
  }, 60_000);

  test("is drawn as nobody has touched it", async () => {
    // The last stop of the Tab key keeps the focus, at the width of a phone as well.
    const plain = SOUND_PAGE.replace("</aside>", '</aside><footer><button type="button">Choices</button></footer>');
    const touched = plain.replace("</head>", "<style>:root:has(a:hover, :focus) * { background: red }</style></head>");
    const output = outputOf({ pages: { "/plain": plain, "/touched": touched } });
    const folder = path.join(output, "pictures");

    mkdirSync(folder);
    await checkSite({ output, pages: ["/plain", "/touched"], pictures: { folder, of: "page" } });

    const pictureOf = (name: string, view: string): Buffer => readFileSync(path.join(folder, `${name}-${view}.png`));
    const unlike = ["1440px-light", "390px-light", "390px-dark", "1440px-dark"].filter(
      (view) => !pictureOf("touched", view).equals(pictureOf("plain", view)),
    );

    expect(unlike).toEqual([]);
  }, 60_000);

  test("fails for the question it asks newcomers, on the home page", async () => {
    const question = QUESTION.replace("<p>", '<p style="color: #aaa">');
    const found = await checkSite({ output: outputOf({ question }), pages: ["/other"] });

    expect(found.filter(({ pathname }) => pathname === "/").map(({ faults }) => faults[0]?.name)).toEqual([
      'color-contrast: <p style="color: #aaa">May we count your visits?</p>',
    ]);
  }, 60_000);
});
