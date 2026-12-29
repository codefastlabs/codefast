import { globSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

import { resolveConsentMode } from "@codefast/tracking";
import { EU_COUNTRY_CODES, resolveRegionFromCountryCode } from "@codefast/tracking/server/region";

import { en } from "#messages/en";
import { vi as vietnamese } from "#messages/vi";
import { EXAMPLE_ITEMS, STORED_ITEMS } from "#privacy/privacy-facts";
import { listOf } from "#site/package-facts";

const LETTERS = Array.from({ length: 26 }, (_, index) => String.fromCharCode(65 + index));
const REPOSITORY = path.resolve(import.meta.dirname, "../../../../..");

/** The short name of a country in `language`. */
function countryNames(language: string): (code: string) => string {
  const names = new Intl.DisplayNames(language, { fallback: "none", style: "short", type: "region" });

  return (code) => names.of(code) ?? code;
}

/** The code of every opt-in country outside the EU that `@codefast/tracking` knows, the UK first, then by English name. */
function optInCountries(): Array<string> {
  const nameOf = countryNames("en");

  return LETTERS.flatMap((first) => LETTERS.map((second) => `${first}${second}`))
    .filter(
      (code) => resolveConsentMode(resolveRegionFromCountryCode(code)) === "opt-in" && !EU_COUNTRY_CODES.has(code),
    )
    .toSorted((left, right) => (left === "GB" ? -1 : right === "GB" ? 1 : nameOf(left).localeCompare(nameOf(right))));
}

describe("the privacy page's facts", () => {
  it("names every region tracking asks for consent first, in each language", () => {
    const countries = optInCountries();
    const english = countries.map(countryNames("en")).map((name) => (name === "UK" ? "the UK" : name));

    expect(en.storedItems.optInRegions).toBe(listOf(["the EU", ...english], en));
    expect(vietnamese.storedItems.optInRegions).toBe(listOf(["EU", ...countries.map(countryNames("vi"))], vietnamese));
  });

  it("lists the key under which the installed router keeps how far a page was scrolled", () => {
    const router = createRequire(import.meta.url).resolve("@tanstack/react-router");
    const { storageKey } = createRequire(router)("@tanstack/router-core") as { readonly storageKey: string };

    expect(STORED_ITEMS.map((item) => item.name)).toContain(storageKey);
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
