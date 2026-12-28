import { describe as tell } from "#report";

const SOUND = { faults: [], isComplete: true };

describe("the report", () => {
  test("says that a site is sound, and how many pages say so", () => {
    expect(
      tell(
        [
          { ...SOUND, pathname: "/" },
          { ...SOUND, pathname: "/api" },
        ],
        "@apps/tv",
      ),
    ).toBe("site-check: no fault on 2 pages of @apps/tv");
  });

  test("tells a fault once, with what was measured, the pages that have it, and how to look again", () => {
    const report = tell(
      [
        { ...SOUND, faults: [{ detail: "390px: by 20px", name: "a choice moves" }], pathname: "/api" },
        { ...SOUND, pathname: "/" },
        {
          ...SOUND,
          faults: [
            { detail: "390px: by 40px", name: "a choice moves" },
            { detail: "", name: "an id is used twice: x" },
          ],
          pathname: "/guides",
        },
      ],
      "@apps/tv",
    );

    expect(report).toBe(`a choice moves
    390px: by 20px
    390px: by 40px
    on /api, /guides

an id is used twice: x
    on /guides

site-check: a fault on 2 of 3 pages of @apps/tv. To check one again, with pictures:
    pnpm site-check --filter=@apps/tv -- /api --shoot page`);
  });

  test("counts the pages after the fifth", () => {
    const pages = Array.from({ length: 8 }, (_, index) => ({
      ...SOUND,
      faults: [{ name: "too wide" }],
      pathname: `/${String(index)}`,
    }));

    expect(tell(pages, "@apps/tv")).toContain("on /0, /1, /2, /3, /4, and 3 more");
  });
});
