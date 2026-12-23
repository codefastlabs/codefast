import { readRegions, regionOf } from "#regions";

const SOURCE = [
  'import { a } from "a";',
  "// #region setup",
  "const bed = a();",
  "// #endregion",
  "",
  "// #region first second",
  "  const shared = 1;",
  "// #endregion",
  "// #region first",
  "it(1);",
  "// #endregion",
  "// #region second",
  "it(2);",
  "  // #region inner",
  "  inner();",
  "  // #endregion",
  "// #endregion",
].join("\n");

describe("readRegions", () => {
  it("gives the whole file without its markers", () => {
    expect(readRegions(SOURCE).whole).not.toContain("#region");
    expect(readRegions(SOURCE).whole).not.toContain("#endregion");
    expect(readRegions(SOURCE).whole).toContain("inner();");
  });

  it("joins a region's spans with a blank line, a span shared by every region its marker names", () => {
    const { regions } = readRegions(SOURCE);

    expect(regions.get("first")).toBe("const shared = 1;\n\nit(1);");
    expect(regions.get("second")).toBe("const shared = 1;\n\nit(2);\n  inner();");
  });

  it("lists regions in the order their first span opens, nested ones included", () => {
    expect([...readRegions(SOURCE).regions.keys()]).toEqual(["setup", "first", "second", "inner"]);
    expect(readRegions(SOURCE).regions.get("inner")).toBe("inner();");
  });

  it("ignores whitespace after a marker's last name, a carriage return included", () => {
    const { regions } = readRegions("// #region first second  \t\r\nit(1);\r\n// #endregion\r\n");

    expect([...regions.keys()]).toEqual(["first", "second"]);
  });

  it("reads a stylesheet's markers from its comments", () => {
    const { regions, whole } = readRegions(
      "a {}\n/* #region tokens fonts */\n:root {\n  --radius: 1rem;\n}\n/* #endregion */\n",
    );

    expect([...regions]).toEqual([
      ["tokens", ":root {\n  --radius: 1rem;\n}"],
      ["fonts", ":root {\n  --radius: 1rem;\n}"],
    ]);
    expect(whole).toBe("a {}\n:root {\n  --radius: 1rem;\n}");
  });

  it("reads a stylesheet's marker whatever the space around the end of its comment", () => {
    const { regions } = readRegions(
      "/* #region tokens  */  \r\na {}\r\n/* #endregion */\n/* #region fonts*/\nb {}\n/* #endregion */",
    );

    expect([...regions.keys()]).toEqual(["tokens", "fonts"]);
  });

  it("fails on a marker left open or an end that closes nothing", () => {
    expect(() => readRegions("// #region open\nx;")).toThrow(/never closed/);
    expect(() => readRegions("x;\n// #endregion")).toThrow(/closes no/);
  });
});

describe("regionOf", () => {
  it("names the file and the region when the region is not marked", () => {
    expect(() => regionOf(SOURCE, "missing", 'Demo file "x"')).toThrow(/Demo file "x" has no region "missing"/);
  });
});
