import { readFileSync } from "node:fs";
import path from "node:path";

import {
  countWord,
  BROWSER_FLOOR,
  camelName,
  floorOf,
  formatDay,
  groupSentences,
  highestFloor,
  defaultPalette,
  installPackages,
  latestRelease,
  listOf,
  newestFirst,
  nodeFloor,
  packageEdges,
  pascalName,
  peerFloor,
  peerNames,
  spokenName,
  subpathNames,
} from "#package-facts";
import type { PackageFacts } from "#site-config";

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
});

describe("countWord", () => {
  it("spells counts to ten and writes larger ones in digits", () => {
    expect(countWord(0)).toBe("zero");
    expect(countWord(4)).toBe("four");
    expect(countWord(10)).toBe("ten");
    expect(countWord(68)).toBe("68");
  });
});

describe("listOf", () => {
  it("joins names the way a sentence lists them", () => {
    expect(listOf([])).toBe("");
    expect(listOf(["a"])).toBe("a");
    expect(listOf(["a", "b"])).toBe("a and b");
    expect(listOf(["a", "b", "c"])).toBe("a, b and c");
  });
});

describe("formatDay", () => {
  it("writes a day in British order, long or short, whatever the time zone", () => {
    expect(formatDay("2026-12-06")).toBe("6 December 2026");
    expect(formatDay("2026-12-06", true)).toBe("6 Dec 2026");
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
    {
      dependencies: ["tv"],
      group: "Interface",
      id: "ui",
      peers: [{ name: "@codefast/theme", optional: false, range: "*" }],
    },
    { dependencies: [], group: "Interface", id: "tv", peers: [] },
    { dependencies: [], group: "Interface", id: "theme", peers: [] },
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
      { from: "ui", kind: "peer", to: "theme" },
    ]);
  });

  it("describes each package that depends on another, and one no edge touches as standing alone", () => {
    expect(groupSentences("Interface", packages, edges)).toEqual([
      "ui depends on tv, installed with it, and takes theme as a peer.",
    ]);
    expect(groupSentences("Analytics", packages, edges)).toEqual(["tracking stands alone."]);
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
    { name: "@codefast/theme", optional: false, range: "*" },
    { name: "react", optional: false, range: ">=19.0.0" },
    { name: "@types/react", optional: true, range: ">=19.0.0" },
    { name: "typescript", optional: true, range: ">=7.0.0" },
  ];

  it("adds the required peers a React project does not already have", () => {
    expect(installPackages("@codefast/ui", peers, false)).toEqual(["@codefast/ui", "@codefast/theme"]);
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
        { name: "@codefast/theme", optional: false, range: ">=0.3.0" },
        { name: "@types/react", optional: true, range: ">=19.0.0" },
        { name: "react", optional: false, range: ">=19.0.0" },
        { name: "react-dom", optional: false, range: ">=19.0.0" },
        { name: "zod", optional: true, range: ">=4.0.0" },
      ]),
    ).toEqual(["React 19", "@codefast/theme"]);
  });
});

describe("BROWSER_FLOOR", () => {
  it("restates the browser floor SUPPORT.md states", () => {
    const support = readFileSync(path.resolve(import.meta.dirname, "../../../../SUPPORT.md"), "utf8");
    const stated = /^Code that runs in a browser supports \*\*(.+?) or later\*\*/m.exec(support)?.[1];

    expect(stated?.replace(/, and /, ", ").replace(/ \(macOS and iOS\)/, "")).toBe(BROWSER_FLOOR.join(", "));
  });
});
