import { readFileSync } from "node:fs";
import path from "node:path";

import { resolveConsentMode } from "@codefast/tracking";
import { EU_COUNTRY_CODES, resolveRegionFromCountryCode } from "@codefast/tracking/server/region";

import { listOf } from "#package-facts";
import { OPT_IN_REGIONS, STORED_ITEMS } from "#privacy-facts";

const LETTERS = Array.from({ length: 26 }, (_, index) => String.fromCharCode(65 + index));
const PRIVACY_PAGE = path.resolve(import.meta.dirname, "../../../../apps/hub/docs/privacy.mdx");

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

    for (const { lasts, name, purpose, where } of STORED_ITEMS) {
      expect(markdown).toContain(`| \`${name}\` | ${where} | ${lasts} | ${purpose} |`);
    }

    expect(markdown.match(/\| `codefast-/g)).toHaveLength(STORED_ITEMS.length);
  });
});
