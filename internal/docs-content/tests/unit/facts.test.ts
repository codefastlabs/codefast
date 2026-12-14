import { fillFacts } from "#facts";

describe("fillFacts", () => {
  it("fills every {{name}} the facts hold, spaces inside the braces allowed", () => {
    expect(
      fillFacts("{{components}} components, {{ palettes }} palettes", { components: "68", palettes: "22" }),
    ).toEqual({ text: "68 components, 22 palettes" });
  });

  it("leaves text without a fact untouched", () => {
    expect(fillFacts("No facts here.", {})).toEqual({ text: "No facts here." });
  });

  it("names the first fact the site does not compute", () => {
    expect(fillFacts("{{components}} and {{themes}}", { components: "68" }).missing).toBe("themes");
  });
});
