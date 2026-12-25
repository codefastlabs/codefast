import { globSync, readFileSync } from "node:fs";
import path from "node:path";

import { resolveConsentMode } from "@codefast/tracking";
import { EU_COUNTRY_CODES, resolveRegionFromCountryCode } from "@codefast/tracking/server/region";

import { listOf } from "#package-facts";
import { EXAMPLE_ITEMS, OPT_IN_REGIONS, STORED_ITEMS } from "#privacy-facts";

const LETTERS = Array.from({ length: 26 }, (_, index) => String.fromCharCode(65 + index));
const REPOSITORY = path.resolve(import.meta.dirname, "../../../..");
const PRIVACY_PAGE = path.join(REPOSITORY, "apps/hub/docs/privacy.mdx");

/** Every opt-in country outside the EU that `@codefast/tracking` knows, by its short English name. */
function optInCountries(): Array<string> {
  const names = new Intl.DisplayNames("en", { fallback: "none", style: "short", type: "region" });

  return LETTERS.flatMap((first) => LETTERS.map((second) => `${first}${second}`))
    .filter(
      (code) => resolveConsentMode(resolveRegionFromCountryCode(code)) === "opt-in" && !EU_COUNTRY_CODES.has(code),
    )
    .map((code) => names.of(code) ?? code)
    .toSorted((left, right) => (left === "UK" ? -1 : right === "UK" ? 1 : left.localeCompare(right)));
}

describe("the privacy page's facts", () => {
  it("names every region tracking asks for consent first", () => {
    expect(OPT_IN_REGIONS).toBe(
      listOf(["the EU", ...optInCountries().map((name) => (name === "UK" ? "the UK" : name))]),
    );
  });

  it("reads the same in the page's Markdown", () => {
    const markdown = readFileSync(PRIVACY_PAGE, "utf8").replaceAll(/\s+/g, " ");

    expect(markdown).toContain(`(${OPT_IN_REGIONS})`);

    for (const { lasts, name, purpose, where } of [...STORED_ITEMS, ...EXAMPLE_ITEMS]) {
      expect(markdown).toContain(`| \`${name}\` | ${where} | ${lasts} | ${purpose} |`);
    }

    expect(markdown.match(/\| `[\w-]+` \|/g)).toHaveLength(STORED_ITEMS.length + EXAMPLE_ITEMS.length);
  });

  it("lists what the examples store, and nothing else", () => {
    const writes = /(?:local|session)Storage\.setItem|document\.cookie =/;
    const stored = globSync("packages/*/docs/demos/**/*.tsx", { cwd: REPOSITORY }).flatMap((file) => {
      const source = readFileSync(path.join(REPOSITORY, file), "utf8");

      return [
        ...(source.includes("<SidebarProvider") ? ["sidebar_state"] : []),
        // An example that names its key any other way is reported by its file.
        ...(writes.test(source) ? [/_KEY = "([^"]+)"/.exec(source)?.[1] ?? file] : []),
      ];
    });

    expect(new Set(stored)).toEqual(new Set(EXAMPLE_ITEMS.map((item) => item.name)));

    // The component keeps its cookie's name and age to itself.
    const sidebar = readFileSync(path.join(REPOSITORY, "packages/ui/src/components/sidebar.tsx"), "utf8");

    expect(sidebar).toContain('SIDEBAR_COOKIE_NAME = "sidebar_state"');
    expect(sidebar).toContain("SIDEBAR_COOKIE_MAX_AGE = 60 * 60 * 24 * 7");
  });
});
