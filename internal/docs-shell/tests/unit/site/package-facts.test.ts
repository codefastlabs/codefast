import { readFileSync } from "node:fs";
import path from "node:path";

import { en } from "#messages/en";
import { vi as vietnamese } from "#messages/vi";
import type { PackageFacts } from "#site/package-facts";
import {
  baselineFloors,
  blockGroups,
  browserFloor,
  camelName,
  floorOf,
  groupSentences,
  highestFloor,
  defaultPalette,
  installCommand,
  installPackages,
  latestRelease,
  listOf,
  mapSentences,
  newestFirst,
  nodeFloor,
  packageEdges,
  pascalName,
  peerFloor,
  peerNames,
  releaseIntro,
  requirementParts,
  setupSteps,
  spokenName,
  subpathNames,
} from "#site/package-facts";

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

describe("floorOf", () => {
  it("reads a >= range as the version a reader names", () => {
    expect(floorOf(">=24.15.0")).toBe("24.15");
    expect(floorOf(">=7.0.0")).toBe("7");
    expect(floorOf(">= 19.2.1")).toBe("19.2.1");
  });

  it("keeps any other range as written", () => {
    expect(floorOf("^19.0.0")).toBe("^19.0.0");
  });
});

describe("highestFloor", () => {
  it("compares versions by number, not as text", () => {
    expect(highestFloor(["9", "24.15", "24.2"])).toBe("24.15");
    expect(highestFloor([])).toBeUndefined();
  });
});

describe("nodeFloor and peerFloor", () => {
  it("take the highest floor any package declares", () => {
    expect(nodeFloor([{ node: ">=24.15.0" }, { node: ">=22.0.0" }])).toBe("24.15");
    expect(
      peerFloor(
        [
          { peers: [{ name: "react", optional: false, range: ">=19.0.0" }] },
          { peers: [{ name: "react", optional: false, range: ">=19.2.0" }] },
          { peers: [] },
        ],
        "react",
      ),
    ).toBe("19.2");
  });

  it("have no floor when no package declares one", () => {
    expect(peerFloor([{ peers: [] }], "typescript")).toBeUndefined();
  });

  it("have the floor of the package that requires one, whatever another takes as an option", () => {
    expect(
      peerFloor(
        [
          { peers: [{ name: "typescript", optional: false, range: ">=7.0.0" }] },
          { peers: [{ name: "typescript", optional: true, range: ">=7.1.0" }] },
        ],
        "typescript",
      ),
    ).toBe("7");
  });
});

describe("listOf", () => {
  it("joins names the way a sentence lists them", () => {
    expect(listOf([], en)).toBe("");
    expect(listOf(["a"], en)).toBe("a");
    expect(listOf(["a", "b"], en)).toBe("a and b");
    expect(listOf(["a", "b", "c"], en)).toBe("a, b and c");
    expect(listOf(["a", "b", "c"], vietnamese)).toBe("a, b và c");
  });
});

describe("latestRelease", () => {
  it("finds the newest tagged day and every package released on it", () => {
    expect(
      latestRelease([
        { id: "di", release: { breaking: false, date: "2026-12-06" } },
        { id: "ui", release: { breaking: false, date: "2026-11-21" } },
        { id: "cli", release: { breaking: false, date: "2026-12-06" } },
        { id: "tv", release: { breaking: false } },
      ]),
    ).toEqual({ day: "2026-12-06", ids: ["di", "cli"] });
  });

  it("has none when no current version is tagged", () => {
    expect(latestRelease([{ id: "di", release: { breaking: false } }])).toBeUndefined();
  });
});

describe("newestFirst", () => {
  it("puts the newest release first, keeps the order of a tie and leaves an untagged package last", () => {
    const released = newestFirst([
      { id: "tv", release: { breaking: false } },
      { id: "ui", release: { breaking: false, date: "2026-11-21" } },
      { id: "di", release: { breaking: false, date: "2026-12-06" } },
      { id: "cli", release: { breaking: false, date: "2026-12-06" } },
      { id: "theme", release: { breaking: false, date: "2026-10-01" } },
    ]);

    expect(released.map(({ id }) => id)).toEqual(["di", "cli", "ui", "theme", "tv"]);
  });
});

describe("packageEdges and groupSentences", () => {
  const packages: ReadonlyArray<Pick<PackageFacts, "dependencies" | "group" | "id" | "peers">> = [
    { dependencies: ["tv"], group: "Interface", id: "ui", peers: [] },
    { dependencies: [], group: "Interface", id: "tv", peers: [] },
    { dependencies: [], group: "Architecture", id: "di", peers: [] },
    {
      dependencies: [],
      group: "Architecture",
      id: "di-testing",
      peers: [{ name: "@codefast/di", optional: false, range: "*" }],
    },
    {
      dependencies: ["outside"],
      group: "Analytics",
      id: "tracking",
      peers: [{ name: "react", optional: false, range: ">=19.0.0" }],
    },
  ];
  const edges = packageEdges(packages);

  it("keeps only edges between listed packages", () => {
    expect(edges).toEqual([
      { from: "ui", kind: "dependency", to: "tv" },
      { from: "di-testing", kind: "peer", to: "di" },
    ]);
  });

  it("describes each package that depends on another, and one no edge touches as standing alone", () => {
    expect(groupSentences("Interface", packages, edges, en)).toEqual(["ui depends on tv, installed with it."]);
    expect(groupSentences("Architecture", packages, edges, en)).toEqual(["di-testing takes di as a peer."]);
    expect(groupSentences("Analytics", packages, edges, en)).toEqual(["tracking stands alone."]);
  });

  it("joins both kinds in one sentence", () => {
    expect(en.packageMap.relation("a", "b", "c")).toBe("a depends on b, installed with it, and takes c as a peer.");
  });
});

describe("subpathNames", () => {
  it("names the direct subpaths under one folder, in manifest order", () => {
    expect(
      subpathNames(
        [".", "./button", "./hooks/use-mobile", "./hooks/use-copy-to-clipboard", "./hooks/*", "./hooks/a/b", "./css/*"],
        "hooks",
      ),
    ).toEqual(["use-mobile", "use-copy-to-clipboard"]);
    expect(subpathNames(["."], "hooks")).toEqual([]);
  });
});

describe("camelName and spokenName", () => {
  it("turn a kebab-case file name into a symbol and into words", () => {
    expect(camelName("use-copy-to-clipboard")).toBe("useCopyToClipboard");
    expect(camelName("button")).toBe("button");
    expect(spokenName("checkbox-group")).toBe("checkbox group");
  });
});

describe("installPackages", () => {
  const peers = [
    { name: "cn", optional: false, range: "*" },
    { name: "react", optional: false, range: ">=19.0.0" },
    { name: "@types/react", optional: true, range: ">=19.0.0" },
    { name: "typescript", optional: true, range: ">=7.0.0" },
  ];

  it("adds the required peers a React project does not already have", () => {
    expect(installPackages("@codefast/tv", peers, false)).toEqual(["@codefast/tv", "cn"]);
  });

  it("installs a dev dependency alone", () => {
    expect(installPackages("@codefast/cli", peers, true)).toEqual(["@codefast/cli"]);
  });
});

describe("pascalName", () => {
  it("turns a kebab-case file name into a component name", () => {
    expect(pascalName("button-group")).toBe("ButtonGroup");
    expect(pascalName("button")).toBe("Button");
  });
});

describe("defaultPalette", () => {
  const colors = { primary: "a", primaryForeground: "b", ring: "c" };
  const palette = (id: string) => ({ dark: colors, id, light: colors });

  it("opens in sky when the package ships it, else in its first palette", () => {
    expect(defaultPalette([palette("red"), palette("sky")])?.id).toBe("sky");
    expect(defaultPalette([palette("red"), palette("teal")])?.id).toBe("red");
    expect(defaultPalette([])).toBeUndefined();
  });
});

describe("peerNames", () => {
  it("names React by its floor first and leaves out optional, type and renderer peers", () => {
    expect(
      peerNames([
        { name: "cn", optional: false, range: ">=0.3.0" },
        { name: "@types/react", optional: true, range: ">=19.0.0" },
        { name: "react", optional: false, range: ">=19.0.0" },
        { name: "react-dom", optional: false, range: ">=19.0.0" },
        { name: "zod", optional: true, range: ">=4.0.0" },
      ]),
    ).toEqual(["React 19", "cn"]);
  });
});

describe("browserFloor", () => {
  it("restates the browser floor SUPPORT.md states", () => {
    const support = readFileSync(path.resolve(import.meta.dirname, "../../../../../SUPPORT.md"), "utf8");
    const stated = /^Code that runs in a browser supports \*\*(.+?) or later\*\*/m.exec(support)?.[1];

    expect(stated?.replace(/, and /, ", ").replace(/ \(macOS and iOS\)/, "")).toBe(browserFloor(en));
  });
});

describe("baselineFloors", () => {
  it("reads every floor and term the packages share from their package.json", () => {
    const floors = baselineFloors(
      [
        facts({
          id: "ui",
          peers: [
            { name: "react", optional: false, range: ">=19.2.0" },
            { name: "typescript", optional: false, range: ">=7.0.0" },
          ],
        }),
        facts({ id: "di", peers: [{ name: "typescript", optional: false, range: ">=7.0.0" }] }),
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

  it("names the packages that take an older React than the highest floor", () => {
    const react = (range: string) => [{ name: "react", optional: false, range }];
    const floors = baselineFloors(
      [
        facts({ id: "ui", peers: react(">=19.2.0") }),
        facts({ id: "theme", peers: react(">=19.0.0") }),
        facts({ id: "tracking", peers: react(">=19.0.0") }),
        facts({ id: "di" }),
      ],
      en,
    );

    expect(floors.find((floor) => floor.label === "React")).toEqual({
      label: "React",
      note: "For ui; theme and tracking from 19. The rest need no React.",
      value: "19.2 and up",
    });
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

describe("installCommand", () => {
  const peers = [
    { name: "cn", optional: false, range: "*" },
    { name: "react", optional: false, range: ">=19.0.0" },
    { name: "@types/react", optional: true, range: ">=19.0.0" },
    { name: "typescript", optional: true, range: ">=7.0.0" },
  ];

  it("adds the required peers a project does not already have", () => {
    expect(installCommand("tv", { peers }, false)).toBe("pnpm add @codefast/tv cn");
  });

  it("installs a dev dependency alone", () => {
    expect(installCommand("cli", { peers }, true)).toBe("pnpm add -D @codefast/cli");
  });
});

describe("mapSentences", () => {
  it("says how each group's packages relate, and last what they are all built with", () => {
    const packages = [
      facts({ dependencies: ["tv"], group: "Interface", id: "ui" }),
      facts({ group: "Interface", id: "tv" }),
      facts({ group: "Tooling", id: "cli" }),
    ];
    const sentences = mapSentences(packages, packageEdges(packages), en);

    expect(sentences.map(({ group }) => group)).toEqual(["Interface", "Tooling"]);
    expect(sentences[0]?.text).toContain("tv");
    expect(sentences[1]?.text).toContain("cli");
  });
});

describe("releaseIntro", () => {
  it("names the newest day and what it moved, and only what a version opens when nothing is tagged", () => {
    const tagged = [facts({ id: "di", release: { breaking: true, date: "2026-12-28" } }), facts({ id: "tv" })];

    expect(releaseIntro(tagged, en)).toContain(en.day("2026-12-28"));
    expect(releaseIntro(tagged, en)).toContain("di");
    expect(releaseIntro([facts({ id: "tv" })], en)).toBe(en.releases.opens);
  });
});

describe("requirementParts", () => {
  const typescript = { name: "typescript", optional: false, range: ">=7.0.0" };
  const ui = facts({
    id: "ui",
    peers: [{ name: "react", optional: false, range: ">=19.2.0" }, typescript],
    runsInBrowser: true,
  });
  const cli = facts({ id: "cli", node: ">=26.0.0", peers: [typescript] });

  it("names the peers and the browsers of a package that has them", () => {
    const parts = requirementParts(ui, [ui, cli], en);

    expect(parts[0]).toContain("React 19.2");
    expect(parts).toContain(browserFloor(en));
  });

  it("leaves the browsers out for a package that runs in none, and names the highest floor for the hub", () => {
    expect(requirementParts(cli, [ui, cli], en)).toEqual([en.requirements.node("26"), en.requirements.typescript("7")]);
    expect(requirementParts(undefined, [ui, cli], en)).toContain(en.requirements.node("26"));
  });
});

describe("blockGroups", () => {
  const exports = ["a", "b", "c", "d", "e"].map((name) => `./hooks/use-${name}`);
  const primitives = ["./primitives/input", "./primitives/checkbox-group"];
  const textsOf = (...args: Parameters<typeof blockGroups>): Array<string> =>
    blockGroups(...args).map(({ text, title }) => `${title}: ${text}`);

  it("counts and names what a package exports, a few hooks and the rest by their number", () => {
    expect(textsOf({ exports: [...exports, "./variants/badge", ...primitives] }, {}, en)).toEqual([
      "5 hooks: `useA`, `useB`, `useC`, `useD` and one more.",
      "1 variant function: Style your own element like a component: `badgeVariants()`, merged through `cn()`.",
      "2 primitives: Unstyled behaviour under the components: input, checkbox group.",
    ]);
    expect(blockGroups({ exports: ["./button"] }, {}, en)).toEqual([]);
  });

  it("names the hooks that a page picks, and the primitives in its order", () => {
    const picks = { hooks: "useB, useA", primitives: "checkbox-group, input" };

    expect(textsOf({ exports: [...exports.slice(0, 2), ...primitives] }, picks, en)).toEqual([
      "2 hooks: `useB` and `useA`.",
      "2 primitives: Unstyled behaviour under the components: checkbox group, input.",
    ]);
  });

  it("refuses a pick that the package does not export, and an order that is not whole", () => {
    expect(() => blockGroups({ exports }, { hooks: "useZ" }, en)).toThrow(
      'BuildingBlocks hooks: the package exports no "useZ"',
    );
    expect(() => blockGroups({ exports: primitives }, { primitives: "input" }, en)).toThrow(
      /name each of input, checkbox-group once/,
    );
    expect(() => blockGroups({ exports: primitives }, { primitives: "input, input" }, en)).toThrow(/once/);
  });
});

describe("setupSteps", () => {
  const colors = { primary: "red", primaryForeground: "white", ring: "red" };
  const palettes = ["rose", "sky"].map((id) => ({ dark: colors, id, light: colors }));

  it("imports the picked theme, then a component that the package has", () => {
    const steps = setupSteps({ exports: ["./button"], id: "ui", palettes }, "rose", en);

    expect(steps.map(({ lang }) => lang)).toEqual(["css", "ts"]);
    expect(steps[0]?.code).toContain('@import "@codefast/ui/css/themes/rose.css";');
    expect(steps[1]?.code).toBe('import { Button } from "@codefast/ui/button";');
  });

  it("has no step for a package that ships no theme", () => {
    expect(setupSteps({ exports: [], id: "di", palettes: [] }, undefined, en)).toEqual([]);
  });
});
