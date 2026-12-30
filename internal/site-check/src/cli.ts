#!/usr/bin/env -S node --disable-warning=ExperimentalWarning
/**
 * Builds the site of the folder it runs in and opens its pages: `site-check [page…] [--shoot page|<selector>]`, or
 * serves it for whoever wants to open one: `site-check --serve`.
 *
 * With no page it opens each one that the site lists. `--shoot` leaves a picture of each view in `.site-check`: of the
 * page, or of the window at an element. With `SITE_CHECK_PART=2/3` it opens the second third of the pages, and leaves
 * the others to runs of their own. That is no argument, because Turbo would build every site again for another one.
 */

import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";

import { describe } from "#report";
import { serveSite } from "#site";
import { checkSite, listPages } from "#site-check";

function refuse(reason: string): never {
  console.error(`site-check: ${reason}`);
  process.exit(2);
}

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: { serve: { type: "boolean" }, shoot: { type: "string" } },
});
const { SITE_CHECK_PART: share = "1/1", TURBO_HASH: turboTask } = process.env;
const { name } = JSON.parse(readFileSync("package.json", "utf8")) as { readonly name: string };
const [part = Number.NaN, parts = Number.NaN] = share.split("/").map(Number);
const wrong = positionals.find((page) => !page.startsWith("/"));

if (wrong !== undefined) {
  refuse(`a page is named by its address, such as /api, not ${wrong}`);
}

if (!(part >= 1 && part <= parts)) {
  refuse(`SITE_CHECK_PART is the number of a part and how many there are, such as 1/2, not ${share}`);
}

// Turbo has built the site when the command is a task of its own. Anyone else would open an old build, or find none.
if (turboTask === undefined) {
  const { status } = spawnSync("turbo", ["run", "build", `--filter=${name}`, "--output-logs=errors-only"], {
    stdio: "inherit",
  });

  if (status !== 0) {
    refuse(`${name} does not build`);
  }
}

const output = path.resolve(".vercel/output");

if (values.serve === true) {
  const { origin } = await serveSite(output);

  console.log(`site-check: ${name} is at ${origin} until this command is stopped`);
  await new Promise(() => {});
}

const folder = path.resolve(".site-check");

if (values.shoot !== undefined) {
  rmSync(folder, { force: true, recursive: true });
  mkdirSync(folder);
}

const pages = positionals.length === 0 ? listPages(output) : positionals;
const reports = await checkSite({
  output,
  pages: pages.filter((_, index) => index % parts === part - 1),
  pictures: values.shoot === undefined ? undefined : { folder, of: values.shoot },
});

console.log(describe(reports, name));

if (values.shoot !== undefined) {
  console.log(`site-check: the pictures are in ${folder}`);
}

process.exit(reports.some(({ faults }) => faults.length > 0) ? 1 : 0);
