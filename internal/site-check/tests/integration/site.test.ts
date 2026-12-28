import { rmSync } from "node:fs";
import path from "node:path";

import type { ServedSite } from "#site";
import { serveSite } from "#site";
import { buildSite, ROUTES } from "#tests/support/built-site";

const apps: Array<string> = [];

/** A built site of the test's own, and the folder of its build. */
function outputOf(...options: Parameters<typeof buildSite>): string {
  const app = buildSite(...options);

  apps.push(app);

  return path.join(app, ".vercel/output");
}

afterAll(() => {
  for (const app of apps) {
    rmSync(app, { force: true, recursive: true });
  }
});

describe("serveSite", () => {
  let site: ServedSite;

  beforeAll(async () => {
    site = await serveSite(
      outputOf({
        pages: { "/guides": "<h1>Guides</h1>" },
        server: `if (pathname === "/echo") {
          return Response.json({ body: await request.text(), country: request.headers.get("x-vercel-ip-country"), method: request.method });
        }`,
      }),
    );
  });

  afterAll(async () => {
    await site.close();
  });

  async function ask(address: string, init?: RequestInit): Promise<Response> {
    return fetch(`${site.origin}${address}`, { redirect: "manual", ...init });
  }

  test("answers with the file of an address, or of the folder it names", async () => {
    const page = await ask("/guides");

    expect(page.status).toBe(200);
    expect(page.headers.get("content-type")).toBe("text/html; charset=utf-8");
    expect(await page.text()).toBe("<h1>Guides</h1>");
    expect((await ask("/site.css")).headers.get("content-type")).toBe("text/css");
  });

  test("sends an address with a slash at its end to the one without, and keeps its query", async () => {
    const { headers, status } = await ask("/guides/?from=mail");

    expect(status).toBe(308);
    expect(headers.get("location")).toBe("/guides?from=mail");
  });

  test("adds the headers of a route that goes on to the next", async () => {
    expect((await ask("/site.js")).headers.get("cache-control")).toBe("max-age=60");
    expect((await ask("/guides")).headers.get("cache-control")).toBeNull();
  });

  test("ends at a route that answers with a status", async () => {
    const { headers, status } = await ask("/assets/missing.js");

    expect(status).toBe(404);
    expect(headers.get("cache-control")).toBe("no-store");
  });

  test("hands what no file answers to the server function, with its method, headers and body", async () => {
    const answer = await ask("/echo", { body: "hello", headers: { "x-vercel-ip-country": "DE" }, method: "POST" });

    expect(await answer.json()).toEqual({ body: "hello", country: "DE", method: "POST" });
    expect((await ask("/no-such-page")).status).toBe(404);
  });

  test("serves the rules to the page as modules without types", async () => {
    const module = await ask("/@site-check/index");
    const source = await module.text();

    expect(module.headers.get("content-type")).toBe("text/javascript");
    expect(source).toContain('from "/@site-check/structure"');
    expect(source).not.toContain("#in-page");
    expect(await (await ask("/@site-check/dom")).text()).not.toContain(": Element");
  });

  test("answers for the scripts that only Vercel has", async () => {
    expect(await (await ask("/_vercel/insights/script.js")).text()).toBe("");
  });

  test("does not leave the folder of the build", async () => {
    expect((await ask("/..%2f..%2f..%2fpackage.json")).status).toBe(404);
  });

  test.each([{ handle: "rewrite" }, { has: [{ key: "x", type: "header" }], src: "/" }])(
    "refuses a route it does not know: %o",
    async (route) => {
      await expect(serveSite(outputOf({ routes: [...ROUTES, route] }))).rejects.toThrow(
        "site-check does not know this kind of route",
      );
    },
  );
});
