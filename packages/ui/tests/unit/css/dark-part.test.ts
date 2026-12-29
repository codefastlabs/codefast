import { addStylesheet } from "#tests/unit/support/stylesheet";

/** The colors that the base styles give the body, and an element without a class in one part of the page. */
function defaultColors({ body = "", page = "", part = "" }): Record<string, string> {
  document.documentElement.className = page;
  document.body.className = body;
  document.body.innerHTML = `<section class="${part}"><p>Text</p></section>`;

  const bodyStyle = getComputedStyle(document.body);
  const { borderTopColor, outlineColor, scrollbarColor } = getComputedStyle(document.querySelector("p")!);

  return {
    background: bodyStyle.backgroundColor,
    line: borderTopColor,
    outline: outlineColor,
    scrollbar: scrollbarColor,
    text: bodyStyle.color,
  };
}

// Tailwind gives `:root` a `--color-*` for each token, and there it stays the color of the page.
describe("the base styles of a page that is dark in part", () => {
  beforeAll(addStylesheet);

  afterEach(() => {
    document.documentElement.className = "";
    document.body.className = "";
    document.body.replaceChildren();
  });

  test("draw the lines and scrollbars of that part as on a dark page", () => {
    const { line, scrollbar } = defaultColors({ page: "dark" });

    expect(defaultColors({ part: "dark" })).toMatchObject({ line, scrollbar });
    expect(defaultColors({})).not.toMatchObject({ line });
  });

  test("give a body with the class all the colors of a dark page", () => {
    expect(defaultColors({ body: "dark" })).toEqual(defaultColors({ page: "dark" }));
  });
});
