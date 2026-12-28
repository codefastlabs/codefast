#!/usr/bin/env -S node --disable-warning=ExperimentalWarning
/**
 * Checks the built site of the folder it runs in: `site-check [page…] [--part 1/2] [--shoot page|<selector>]`.
 *
 * With no page it opens each one that the site lists. `--part` leaves the others to the runs that have the other parts.
 * `--shoot` leaves a picture of each view in `.site-check`: of the page, or of the window at an element.
 */

import { existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";

import { describe } from "#report";
import { checkSite, listPages } from "#site-check";

function refuse(reason: string): never {
  console.error(`site-check: ${reason}`);
  process.exit(2);
}

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: { part: { default: "1/1", type: "string" }, shoot: { type: "string" } },
});
const output = path.resolve(".vercel/output");
const folder = path.resolve(".site-check");
const { name } = JSON.parse(readFileSync("package.json", "utf8")) as { readonly name: string };
const wrong = positionals.find((page) => !page.startsWith("/"));
const [part = Number.NaN, parts = Number.NaN] = values.part.split("/").map(Number);

if (wrong !== undefined) {
  refuse(`a page is named by its address, such as /api, not ${wrong}`);
}

if (!(part >= 1 && part <= parts)) {
  refuse(`a part is named by its number and how many there are, such as 1/2, not ${values.part}`);
}

if (!existsSync(output)) {
  refuse(`${name} is not built. Turbo builds it first: pnpm site-check --filter=${name}`);
}

if (values.shoot !== undefined) {
  rmSync(folder, { force: true, recursive: true });
  mkdirSync(folder);
}

const all = positionals.length === 0 ? listPages(output) : positionals;
const reports = await checkSite({
  output,
  pages: all.filter((_, index) => index % parts === part - 1),
  pictures: values.shoot === undefined ? undefined : { folder, of: values.shoot },
});

console.log(describe(reports, name));

if (values.shoot !== undefined) {
  console.log(`site-check: the pictures are in ${folder}`);
}

process.exit(reports.some(({ faults }) => faults.length > 0) ? 1 : 0);
