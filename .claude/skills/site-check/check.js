// Measures the production build of one docs site in a headless browser:
//   node .claude/skills/site-check/check.js ui /components/form/select /api/chart
//   node .claude/skills/site-check/check.js ui                      every page of the sitemap
//   node .claude/skills/site-check/check.js ui /components/form/select --shoot "#related" --out <folder>
//                                                                   pictures too, of the whole page with --shoot page
// It reports what a script can decide and leaves judgement (the boards, the words, behavior) to the reviewer. A page
// with a fault is measured on the live site too, and once more on its own when the live site has no such fault, so what
// is left is a fault the build brings.
import { execFileSync } from "node:child_process";
import { createReadStream, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import { parseArgs } from "node:util";

import axe from "axe-core";
import { chromium } from "playwright-core";

const WIDTHS = [320, 390, 768, 820, 908, 1024, 1100, 1164, 1280, 1440];
const SCHEMES = ["light", "dark"];
const VIEW_WIDTHS = [1440, 390];
const HEIGHT = 900;
const PAGES_AT_ONCE = 6;
const PAGE_TIMEOUT = 20_000;
const QUIET_TIMEOUT = 3000;
const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
// A static server has no server functions, and Vercel serves its own scripts only on a deployment.
const EXPECTED_FAILURES = /\/_serverFn\/|\/_vercel\/(?:insights|speed-insights)\//;
const ANALYTICS = /google-analytics\.com|googletagmanager\.com|\/_vercel\/(?:insights|speed-insights)\//;

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: { out: { type: "string" }, shoot: { type: "string" } },
});
const [site, ...requested] = positionals;
const root = execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim();
const folder = path.join(root, `apps/${site}/.vercel/output/static`);

if (site === undefined || !existsSync(folder)) {
  throw new Error(`No build at ${folder}: run pnpm --filter @apps/<site> build`);
}

const { sites } = JSON.parse(readFileSync(path.join(root, ".github/sites.json"), "utf8"));
const live = sites[site]?.url;
const out = values.out ?? path.join(tmpdir(), `site-check-${site}`);

mkdirSync(out, { recursive: true });

// --- The build, served from its own folder ---------------------------------------------------------------------------

const TYPES = {
  ".css": "text/css",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".json": "application/json",
  ".md": "text/markdown; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".woff2": "font/woff2",
  ".xml": "application/xml",
};

function fileFor(url) {
  const pathname = decodeURIComponent(new URL(url, "http://localhost").pathname);
  const file = path.join(folder, pathname);

  if (!file.startsWith(folder)) {
    return undefined;
  }

  return [file, `${file.replace(/\/$/, "")}.html`, path.join(file, "index.html")].find(
    (candidate) => existsSync(candidate) && statSync(candidate).isFile(),
  );
}

const server = createServer((request, response) => {
  const file = fileFor(request.url ?? "/");

  if (file === undefined) {
    response.writeHead(404).end();
    return;
  }

  response.writeHead(200, { "content-type": TYPES[path.extname(file)] ?? "application/octet-stream" });
  createReadStream(file).pipe(response);
});

await new Promise((resolve) => {
  server.listen(0, "127.0.0.1", resolve);
});

const local = `http://localhost:${server.address().port}`;

// --- What runs in the page -------------------------------------------------------------------------------------------

/** The page's width when it is wider than its window, with the elements whose edge makes it so. */
function measureWidth() {
  const { clientWidth, scrollWidth } = document.documentElement;

  if (scrollWidth <= clientWidth) {
    return undefined;
  }

  const widest = [...document.body.querySelectorAll("*")].filter(
    (element) => Math.abs(element.getBoundingClientRect().right + scrollX - scrollWidth) <= 1,
  );

  return {
    by: widest.slice(-2).map((element) => {
      const text = element.textContent?.trim().replaceAll(/\s+/g, " ").slice(0, 40) ?? "";
      const name = [element.tagName.toLowerCase(), ...element.classList].slice(0, 3).join(".");

      return `${name} "${text}"`;
    }),
    page: scrollWidth,
  };
}

/** Ids used twice, and links to a place in the page that is not there. */
function measureIds() {
  const ids = [...document.querySelectorAll("[id]")].map((element) => element.id);
  const known = new Set(ids);
  // A demo's own links are samples, such as a menu's "#blog".
  const anchors = [...document.querySelectorAll('a[href^="#"]')]
    .filter((link) => !link.closest("[data-demo], [data-specimen]"))
    .map((link) => link.getAttribute("href").slice(1));

  return {
    dead: [...new Set(anchors.filter((id) => id !== "" && !known.has(decodeURIComponent(id))))],
    twice: [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))],
  };
}

/**
 * Brings each demo into view and waits for React to take it over. A demo hydrates once it is seen, and until then it is
 * markup that lacks what its component adds, so measuring it early reports faults no visitor meets.
 */
async function wakeDemos() {
  const awake = (demo) => {
    const frame = demo.querySelector("iframe");
    const elements = [
      ...(frame === null ? demo.querySelectorAll("*") : frame.contentDocument.querySelectorAll("main *")),
    ];
    const taken = elements.filter((element) => Object.keys(element).some((key) => key.startsWith("__reactFiber$")));

    return taken.length > elements.length / 2;
  };

  for (const demo of document.querySelectorAll("[data-demo]")) {
    const end = performance.now() + 2000;

    demo.scrollIntoView({ block: "center" });

    while (!awake(demo) && performance.now() < end) {
      await new Promise((resolve) => requestAnimationFrame(resolve));
    }
  }

  scrollTo(0, 0);
}

/** Waits for what follows a new width by a frame, such as the Tab stop of a box that has just begun to scroll. */
async function followWidth() {
  for (let frame = 0; frame < 2; frame += 1) {
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }
}

async function runAxe(tags) {
  const { violations } = await globalThis.axe.run(document, {
    resultTypes: ["violations"],
    runOnly: { type: "tag", values: tags },
  });

  return violations.flatMap((violation) =>
    violation.nodes.map((node) => ({ element: node.html.slice(0, 160), rule: violation.id })),
  );
}

// --- One page --------------------------------------------------------------------------------------------------------

const browser = await chromium.launch({ channel: "chrome" });

/** A fault, and the views it shows in. React's generated ids differ from build to build, so none is part of its name. */
function note(faults, fault, view) {
  const name = fault.replaceAll(/_[Rr]_\w*?_/g, "_R_");

  faults.set(name, [...(faults.get(name) ?? []), ...(view === undefined ? [] : [view])]);
}

/** Adds what goes wrong while `page` loads and runs to `faults`. */
function listen(page, faults) {
  page.on("pageerror", (error) => note(faults, `page error: ${error.message.split("\n")[0]}`));
  page.on("console", (message) => {
    if (message.type() === "error" && !message.text().startsWith("Failed to load resource")) {
      note(faults, `console error: ${message.text().split("\n")[0].slice(0, 200)}`);
    }
  });
  page.on("response", (response) => {
    if (response.status() >= 400 && !EXPECTED_FAILURES.test(response.url())) {
      note(faults, `request failed: ${response.status()} ${new URL(response.url()).pathname}`);
    }
  });
}

async function shoot(page, name) {
  const file = path.join(out, name);

  if (values.shoot === "page") {
    await page.screenshot({ fullPage: true, path: file });
    return;
  }

  const target = page.locator(values.shoot).first();

  if ((await target.count()) > 0) {
    await target.scrollIntoViewIfNeeded();
    await page.screenshot({ path: file });
  }
}

/**
 * Every fault of the page at `base`, named the same on the build and on the live site. Each color scheme is a load of
 * its own: a switch would be measured halfway through the colors' transition.
 */
async function measure(base, pathname, shots) {
  const faults = new Map();

  for (const scheme of SCHEMES) {
    const context = await browser.newContext({
      colorScheme: scheme,
      reducedMotion: "reduce",
      viewport: { height: HEIGHT, width: VIEW_WIDTHS[0] },
    });

    try {
      await context.route(ANALYTICS, (route) => route.abort());

      const page = await context.newPage();

      page.setDefaultTimeout(PAGE_TIMEOUT);
      listen(page, faults);

      const response = await page.goto(base + pathname, { waitUntil: "load" });

      if (!response?.ok()) {
        return { faults, missing: true };
      }

      await page.evaluate(wakeDemos);
      // A page that keeps asking for something, such as a video, is measured as it stands.
      await page.waitForLoadState("networkidle", { timeout: QUIET_TIMEOUT }).catch(() => undefined);

      if (scheme === SCHEMES[0]) {
        const { dead, twice } = await page.evaluate(measureIds);

        for (const id of dead) {
          note(faults, `dead anchor: #${id}`);
        }

        for (const id of twice) {
          note(faults, `id used twice: ${id}`);
        }

        for (const width of WIDTHS) {
          await page.setViewportSize({ height: HEIGHT, width });

          const wide = await page.evaluate(measureWidth);

          if (wide !== undefined) {
            note(faults, `scrolls sideways, by ${wide.by.join(" and ")}`, `${wide.page}px wide at ${width}px`);
          }
        }
      }

      await Promise.all(page.frames().map((frame) => frame.evaluate(axe.source)));

      for (const width of VIEW_WIDTHS) {
        await page.setViewportSize({ height: HEIGHT, width });
        await page.evaluate(followWidth);

        for (const { element, rule } of await page.evaluate(runAxe, AXE_TAGS)) {
          note(faults, `${rule}: ${element}`, `${width}px ${scheme}`);
        }

        if (shots && values.shoot !== undefined) {
          await shoot(page, `${pathname.replaceAll("/", "_").replace(/^_$/, "_home")}-${width}-${scheme}.png`);
        }
      }
    } finally {
      await context.close();
    }
  }

  return { faults, missing: false };
}

// --- The run ---------------------------------------------------------------------------------------------------------

function sitemapPages() {
  const sitemap = readFileSync(path.join(folder, "sitemap.xml"), "utf8");

  return [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => new URL(match[1]).pathname);
}

/** The page's faults, or `undefined` when the measurement itself failed. */
async function measured(base, pathname, shots) {
  try {
    return await measure(base, pathname, shots);
  } catch (error) {
    console.error(`${base}${pathname}: ${error.message.split("\n")[0]}`);

    return undefined;
  }
}

const started = Date.now();
const pages = requested.length > 0 ? requested : sitemapPages();
const queue = [...pages];
const report = [];
const unmeasured = [];

// An accessibility fault is named after its element, so once a live page has it, every page that draws the element has a
// known fault. Without this, one fault in the shell sends every page of the run to the live site.
const NAMES_ITS_ELEMENT = /^[a-z-]+: </;
const liveElements = new Set();

/** The page's faults split into those the build brings and those the live site has, and what to say about the page. */
async function compared(page, names) {
  if (live === undefined || names.every((name) => liveElements.has(name))) {
    return { brought: live === undefined ? names : [], known: live === undefined ? [] : names, remark: "" };
  }

  const before = await measured(live, page, false);

  for (const name of before?.faults.keys() ?? []) {
    if (NAMES_ITS_ELEMENT.test(name)) {
      liveElements.add(name);
    }
  }

  const isKnown = (name) => liveElements.has(name) || before?.faults.has(name) === true;
  const missing = before?.missing === true ? " (not on the live site)" : "";

  return {
    brought: names.filter((name) => !isKnown(name)),
    known: names.filter((name) => isKnown(name)),
    remark: before === undefined ? " (not compared: the live page was not measured)" : missing,
  };
}

await Promise.all(
  Array.from({ length: PAGES_AT_ONCE }, async () => {
    for (let page = queue.shift(); page !== undefined; page = queue.shift()) {
      const build = await measured(local, page, true);

      if (build === undefined) {
        unmeasured.push(page);
      } else if (build.faults.size > 0) {
        report.push({ page, ...(await compared(page, [...build.faults.keys()])) });
      }
    }
  }),
);

report.sort((left, right) => left.page.localeCompare(right.page));

for (const entry of report.filter(({ brought }) => brought.length > 0)) {
  const again = await measured(local, entry.page, false);

  entry.brought = entry.brought.flatMap((name) =>
    again === undefined || again.faults.has(name) ? [[name, ...(again?.faults.get(name) ?? [])].join("\n    ")] : [],
  );
}

const built = statSync(path.join(folder, "index.html")).mtime;
const committed = new Date(execFileSync("git", ["log", "-1", "--format=%cI"], { encoding: "utf8" }).trim());
const faulty = report.filter(({ brought }) => brought.length > 0);

console.log(`${site}: ${pages.length} pages of ${folder}`);
console.log(
  built < committed
    ? `The build is older than the last commit (${built.toISOString()} < ${committed.toISOString()}): build again.`
    : `Built ${built.toISOString()}, after the last commit.`,
);

for (const { brought, page, remark } of faulty) {
  console.log(`\n${page}${remark}`);

  for (const fault of brought) {
    console.log(`  ${fault}`);
  }
}

if (unmeasured.length > 0) {
  console.log(`\nNot measured, so not passed: ${unmeasured.join(", ")}`);
}

console.log(
  `\n${faulty.length === 0 ? "No fault" : `Faults on ${faulty.length} pages`} that the live site does not have; ${report.reduce((sum, { known }) => sum + known.length, 0)} it has too, in report.json.`,
);
console.log(
  `${values.shoot === undefined ? "" : "Pictures and "}report.json in ${out}. ${Math.round((Date.now() - started) / 1000)}s.`,
);
writeFileSync(path.join(out, "report.json"), JSON.stringify(report, undefined, 2));
// Playwright stops the browser as the process exits; closed first, Chrome sometimes takes half a minute.
process.exit(faulty.length + unmeasured.length === 0 ? 0 : 1);
