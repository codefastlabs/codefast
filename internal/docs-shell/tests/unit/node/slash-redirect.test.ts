import { SLASH_REDIRECT } from "#node/slash-redirect";

/** Where Vercel sends a visitor of `pathname`: it fills `$1` as a string replacement does. */
function destination(pathname: string): string {
  return pathname.replace(new RegExp(SLASH_REDIRECT.src), SLASH_REDIRECT.headers.Location);
}

describe("SLASH_REDIRECT", () => {
  it.each([
    ["/guides/", "/guides"],
    ["/guides/how-to/build-a-data-table/", "/guides/how-to/build-a-data-table"],
    ["/docs/di.md/", "/docs/di.md"],
  ])("sends %s to %s", (pathname, address) => {
    expect(destination(pathname)).toBe(address);
  });

  it.each(["/", "/guides", "/guides/how-to/build-a-data-table", "/pagefind/pagefind.js"])(
    "leaves %s alone",
    (pathname) => {
      expect(destination(pathname)).toBe(pathname);
    },
  );

  it.each(["//example.com/", "/%2Fexample.com/", String.raw`/\example.com/`])(
    "leads no visitor to another site by %s",
    (pathname) => {
      expect(destination(pathname)).toBe(pathname);
    },
  );
});
