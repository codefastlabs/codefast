/** Runs the command as a site's script does, in the folder of the site. */

import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { buildSite, SOUND_PAGE } from "#tests/support/built-site";

const CLI = fileURLToPath(new URL("../../src/cli.ts", import.meta.url));

function run(app: string, ...args: ReadonlyArray<string>): { readonly output: string; readonly status: number | null } {
  const { status, stderr, stdout } = spawnSync(CLI, args, { cwd: app, encoding: "utf8" });

  return { output: `${stdout}${stderr}`.trim(), status };
}

describe("site-check", () => {
  let app = "";

  beforeAll(() => {
    app = buildSite({ pages: { "/broken": SOUND_PAGE.replace("<main>", '<main id="first">') } });
  });

  afterAll(() => {
    rmSync(app, { force: true, recursive: true });
  });

  test("says how to build a site that is not built", () => {
    const empty = mkdtempSync(path.join(tmpdir(), "site-check-"));

    writeFileSync(path.join(empty, "package.json"), JSON.stringify({ name: "@apps/fake" }));
    expect(run(empty)).toEqual({
      output: "site-check: @apps/fake is not built. Turbo builds it first: pnpm site-check --filter=@apps/fake",
      status: 2,
    });
    rmSync(empty, { recursive: true });
  });

  test("refuses a page that is not named by its address", () => {
    expect(run(app, "broken")).toEqual({
      output: "site-check: a page is named by its address, such as /api, not broken",
      status: 2,
    });
  });

  test.each(["2", "0/2", "3/2", "one/two"])("refuses the part %s", (part) => {
    expect(run(app, "--part", part)).toEqual({
      output: `site-check: a part is named by its number and how many there are, such as 1/2, not ${part}`,
      status: 2,
    });
  });

  test("checks the pages it is given, and leaves a picture of each view", () => {
    const { output, status } = run(app, "/", "--shoot", "page");

    expect(output).toContain("site-check: no fault on 1 page of @apps/fake");
    expect(status).toBe(0);
    expect(readdirSync(path.join(app, ".site-check")).toSorted()).toEqual([
      "home-1440px-dark.png",
      "home-1440px-light.png",
      "home-390px-dark.png",
      "home-390px-light.png",
    ]);
  }, 60_000);

  test("checks its part of the pages, and fails for a fault that a second look finds again", () => {
    // Of the pages at `/`, `/broken` and the missing one, the second part has the one in the middle.
    const { output, status } = run(app, "--part", "2/2");

    expect(output).toContain("an id is used twice: first\n    on /broken\n\nsite-check: a fault on 1 of 1 page");
    expect(status).toBe(1);
  }, 60_000);
});
