import { en } from "#messages/en";
import type { PackageFacts } from "#site/site-config";
import { baselineFloors } from "#tags/baseline";

function facts(overrides: Partial<PackageFacts> & Pick<PackageFacts, "id">): PackageFacts {
  return {
    dependencies: [],
    description: "A package.",
    exports: [],
    group: "Tooling",
    install: `pnpm add @codefast/${overrides.id}`,
    license: "MIT",
    node: ">=24.15.0",
    palettes: [],
    peers: [],
    records: [],
    release: { breaking: false },
    runsInBrowser: false,
    sections: [],
    version: "0.4.0",
    ...overrides,
  };
}

describe("baselineFloors", () => {
  it("reads every floor and term the packages share from their package.json", () => {
    const floors = baselineFloors(
      [
        facts({
          id: "ui",
          peers: [
            { name: "react", optional: false, range: ">=19.2.0" },
            { name: "typescript", optional: true, range: ">=7.0.0" },
          ],
        }),
        facts({ id: "di", peers: [{ name: "typescript", optional: true, range: ">=7.0.0" }] }),
      ],
      en,
    );

    expect(floors.map((floor) => [floor.label, floor.value])).toEqual([
      ["TypeScript", "7 and up"],
      ["Node.js", "24.15 and up"],
      ["React", "19.2 and up"],
      ["Versions", "0.x"],
      ["License", "MIT"],
    ]);
    expect(floors.find((floor) => floor.label === "React")?.note).toBe("For ui. The rest need no React.");
    expect(floors.find((floor) => floor.label === "Node.js")?.note).toBe(
      "The same engines floor in every package.json.",
    );
  });

  it("leaves out what the packages do not share", () => {
    const floors = baselineFloors(
      [
        facts({ id: "ui", license: "MIT", node: ">=24.15.0", version: "1.0.0" }),
        facts({ id: "di", license: "Apache-2.0", node: ">=22.0.0", version: "0.4.0" }),
      ],
      en,
    );

    expect(floors.map((floor) => floor.label)).toEqual(["Node.js"]);
    expect(floors[0]?.note).toBe("The highest engines floor any package.json declares.");
  });
});
