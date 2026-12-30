/** Writes a small site as Vercel's build of a real one leaves it. */

import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const STYLE = `
body { margin: 0; overflow-wrap: break-word; font: 16px/1.5 sans-serif; color: #111; background: #fff; }
a { color: #04c; }
:focus-visible { outline: 2px solid #04c; outline-offset: 2px; }
h2 { scroll-margin-top: 80px; }
header, footer { padding: 16px; }
header { position: sticky; top: 0; background: #fff; }
main { padding: 16px; max-width: 720px; }
aside nav { position: fixed; top: 80px; right: 16px; display: grid; gap: 8px; }
label, a, button { min-height: 24px; }
.docs-prose > p { margin: 8px 0; }
.tall { height: 1200px; }
.scrolls { overflow-x: auto; }
.wide { width: 2000px; }
.clips { overflow: hidden; padding: 8px; }
.bare { list-style: none; margin: 0; padding: 0; }
[data-slot=steps] { margin-left: 14px; border-left: 1px solid; padding-left: 28px; }
[data-slot=steps] h3 { position: relative; }
[data-slot=steps] h3::before { content: "1"; position: absolute; left: -43px; width: 29px; text-align: center; }
[data-slot=consent-banner], [data-slot=popover-content] { position: fixed; inset: auto auto 16px 16px; padding: 16px; background: #fff; }
@media (width < 1024px) { aside nav { display: none; } }
@media (width >= 1024px) { .phone { display: none; } }
@media (width < 768px) { thead { display: none; } tr, td { display: block; } }
@media (prefers-color-scheme: dark) {
  body, header, [data-slot=consent-banner], [data-slot=popover-content] { color: #eee; background: #111; }
  a { color: #9cf; }
}
`;

/** Takes the page over as React does, asks a newcomer the question, marks the outline, and opens it on a phone. */
const SCRIPT = `
for (const element of document.querySelectorAll("body *")) {
  element.__reactFiber$fake = {};
}

if (!document.cookie.includes("answer=")) {
  document.body.insertAdjacentHTML("beforeend", QUESTION);
  document.querySelector("[data-action=reject]").addEventListener("click", (event) => {
    document.cookie = "answer=no; path=/";
    event.target.closest("section").remove();
  });
}

addEventListener("hashchange", () => {
  for (const link of document.querySelectorAll("aside nav a")) {
    link.ariaCurrent = link.hash === location.hash ? "location" : null;
  }
});

document.querySelector(".phone")?.addEventListener("click", () => {
  const outline = document.createElement("div");

  outline.dataset.slot = "popover-content";
  outline.innerHTML = document.querySelector("aside nav").innerHTML;
  outline.addEventListener("click", () => outline.remove());
  document.body.append(outline);
});
`;

/** The question about counting visits, which a site asks each newcomer. */
export const QUESTION = `<section aria-label="Privacy" data-slot="consent-banner">
<p>May we count your visits?</p>
<button type="button" data-action="reject">Decline</button>
</section>`;

/**
 * A page without a fault, with one of each thing that a rule looks at. Its last demo holds what axe reports and no
 * visitor meets: the letters of a logo, the label of a disabled button, what an open menu hides, and the stop between a
 * menu and its panel.
 */
export const SOUND_PAGE = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<title>A sound page</title>
<link rel="stylesheet" href="/site.css">
</head>
<body>
<header data-site-header><nav aria-label="Main"><a href="/">Home</a> <a href="/other">Other</a></nav></header>
<main>
<h1>A sound page</h1>
<button class="phone" type="button">On this page</button>
<div class="docs-prose">
<h2 id="first">First</h2>
<p>Words with <a href="/other">a link</a>.</p>
<div data-demo="size"><div><fieldset>
<legend>Size</legend>
<label><input type="radio" name="size" checked> Small</label>
<label><input type="radio" name="size"> Large</label>
</fieldset></div></div>
<div data-demo="exceptions"><div><div>
<p>A paragraph of the demo's own</p>
<ul class="bare"><li>An entry of the demo's own</li></ul>
<p><span data-logotype style="color: #aaa">logo</span></p>
<label for="off" style="color: #aaa">Off</label> <button id="off" type="button" disabled></button>
<div aria-hidden="true" data-aria-hidden="true"><button type="button">Behind the menu</button></div>
<nav aria-label="Sample"><div data-slot="navigation-menu"><span aria-hidden="true" tabindex="0"></span></div></nav>
</div></div></div>
<div class="scrolls"><table>
<caption>Values</caption>
<thead><tr><th>Name</th></tr></thead>
<tbody><tr><td>Value</td></tr></tbody>
</table></div>
<div class="scrolls" role="region" aria-label="Code" tabindex="0"><pre class="wide">const code = 1;</pre></div>
<ul><li>An entry with a bullet</li></ul>
<ul role="list" class="bare"><li>An entry without one</li></ul>
<p class="tall">A long paragraph</p>
<h2 id="last">Last</h2>
<div data-slot="steps"><h3>A step</h3></div>
<p class="tall">Another long paragraph</p>
</div>
</main>
<aside><nav aria-label="On this page"><ul class="bare"><li><a href="#first">First</a></li> <li><a href="#last">Last</a></li></ul></nav></aside>
<script src="/site.js"></script>
</body>
</html>`;

/** What `config.json` of a site says: an address without a slash at its end, files first, the function for the rest. */
export const ROUTES: ReadonlyArray<object> = [
  { headers: { Location: "/$1" }, src: "^/((?:[\\w.-]+/)*[\\w.-]+)/$", status: 308 },
  { continue: true, headers: { "cache-control": "max-age=60" }, src: "/site\\.(?:css|js)" },
  { handle: "filesystem" },
  { continue: false, headers: { "cache-control": "no-store" }, src: "/assets/(.*)", status: 404 },
  { dest: "/__server", src: "/(.*)" },
];

interface BuiltSite {
  /** The pages by their addresses. The one at `/` is the sound one unless it is given. */
  readonly pages?: Readonly<Record<string, string>>;
  readonly question?: string;
  readonly routes?: ReadonlyArray<object>;
  /** The body of the server function, which answers what no file does. */
  readonly server?: string;
}

/**
 * Writes the build of a site and gives the folder of its app.
 */
export function buildSite({ pages = {}, question = QUESTION, routes = ROUTES, server = "" }: BuiltSite = {}): string {
  const app = mkdtempSync(path.join(tmpdir(), "site-check-"));
  const output = path.join(app, ".vercel/output");
  const all = { "/": SOUND_PAGE, ...pages };
  const write = (file: string, content: string): void => {
    mkdirSync(path.dirname(path.join(output, file)), { recursive: true });
    writeFileSync(path.join(output, file), content);
  };

  writeFileSync(path.join(app, "package.json"), JSON.stringify({ name: "@apps/fake" }));
  write("config.json", JSON.stringify({ routes, version: 3 }));
  write(
    "static/sitemap.xml",
    `<urlset>${Object.keys(all)
      .map((pathname) => `<url><loc>https://example.com${pathname}</loc></url>`)
      .join("")}</urlset>`,
  );
  write("static/site.css", STYLE);
  write("static/site.js", `const QUESTION = ${JSON.stringify(question)};\n${SCRIPT}`);

  for (const [pathname, page] of Object.entries(all)) {
    write(`static${pathname}/index.html`, page);
  }

  write(
    "functions/__server.func/index.mjs",
    `const page = ${JSON.stringify(SOUND_PAGE)};

export default {
  async fetch(request) {
    const { pathname } = new URL(request.url);
    ${server}
    return new Response(page, { headers: { "content-type": "text/html" }, status: 404 });
  },
};
`,
  );

  return app;
}
