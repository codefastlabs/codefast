/** Runs the command as a site's script does, in the folder of the site. */

import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { buildSite, SOUND_PAGE } from "#tests/support/built-site";

const CLI = fileURLToPath(new URL("../../src/cli.ts", import.meta.url));

/** Runs the command as Turbo does once the site is built, unless `env` says otherwise. */
function run(
  app: string,
  args: ReadonlyArray<string>,
  env: NodeJS.ProcessEnv = {},
): { readonly output: string; readonly status: number | null } {
  const { status, stderr, stdout } = spawnSync(CLI, args, {
    cwd: app,
    encoding: "utf8",
    env: { ...process.env, TURBO_HASH: "built", ...env },
  });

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

  test("builds the site first when Turbo has not", () => {
    const bin = mkdtempSync(path.join(tmpdir(), "site-check-bin-"));
    const byHand = { PATH: `${bin}${path.delimiter}${process.env["PATH"] ?? ""}`, TURBO_HASH: undefined };

    writeFileSync(path.join(bin, "turbo"), '#!/bin/sh\necho "turbo $*"\nexit 1\n', { mode: 0o755 });
    expect(run(app, [], byHand)).toEqual({
      output: "turbo run build --filter=@apps/fake --output-logs=errors-only\nsite-check: @apps/fake does not build",
      status: 2,
    });
    rmSync(bin, { recursive: true });
  });

  test("refuses a page that is not named by its address", () => {
    expect(run(app, ["broken"])).toEqual({
      output: "site-check: a page is named by its address, such as /api, not broken",
      status: 2,
    });
  });

  test.each(["2", "0/2", "3/2", "one/two"])("refuses the part %s", (part) => {
    expect(run(app, [], { SITE_CHECK_PART: part })).toEqual({
      output: `site-check: SITE_CHECK_PART is the number of a part and how many there are, such as 1/2, not ${part}`,
      status: 2,
    });
  });

  test("serves the build until it is stopped", async () => {
    const server = spawn(CLI, ["--serve"], { cwd: app, env: { ...process.env, TURBO_HASH: "built" } });

    try {
      const [said] = (await once(server.stdout, "data")) as [Buffer];
      const origin = /^site-check: @apps\/fake is at (http:\/\/localhost:\d+) until/.exec(String(said))?.[1];
      const page = await fetch(`${origin ?? ""}/broken`);

      expect(page.status).toBe(200);
      expect(server.exitCode).toBeNull();
    } finally {
      server.kill();
    }
  });

  test("checks the pages it is given, and leaves a picture of each view", () => {
    const { output, status } = run(app, ["/", "--shoot", "page"]);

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
    const { output, status } = run(app, [], { SITE_CHECK_PART: "2/2" });

    expect(output).toContain("an id is used twice: first\n    on /broken\n\nsite-check: a fault on 1 of 1 page");
    expect(status).toBe(1);
  }, 60_000);
});
