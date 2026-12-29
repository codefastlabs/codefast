import { createNumberReader } from "#lib/number-reader";

/**
 * Locales that differ in their digits, separators, groups, signs, direction marks, plural forms or the sign's place.
 */
const LOCALES = [
  "ar-AE",
  "ar-EG",
  "bg-BG",
  "blo-BJ",
  "bn-BD",
  "cs-CZ",
  "da-DK",
  "de-AT",
  "de-CH",
  "de-DE",
  "en-IN",
  "en-US",
  "es-ES",
  "es-PY",
  "et-EE",
  "fa-IR",
  "ff-Adlm-GN",
  "fi-FI",
  "fil-PH",
  "fr-CH",
  "fr-FR",
  "fy-NL",
  "he-IL",
  "hi-IN-u-nu-deva",
  "hsb-DE",
  "hy-AM",
  "it-IT",
  "ja-JP",
  "ko-KR",
  "lt-LT",
  "mr-IN",
  "my-MM",
  "nb-NO",
  "ne-NP",
  "nl-NL",
  "pl-PL",
  "pt-BR",
  "pt-CV",
  "ru-RU",
  "sl-SI",
  "sv-SE",
  "th-TH-u-nu-thai",
  "tr-TR",
  "ur-PK",
  "vi-VN",
  "zh-CN",
  "zh-CN-u-nu-hanidec",
];

const AMOUNTS = [0, 1, -1, 2, 3, 4, 7, 11, 0.5, -0.25, 1249.75, -1249.75, 1_234_567.89, -9_876_543.21];
const ROUND_AMOUNTS = [0, 1, -1, 2, 25, 1000, -1000, 1200, 3000, 4000, 2_500_000, -3_400_000_000];

/**
 * Formats, each with numbers that it writes in full.
 */
const FORMATS: Array<[Intl.NumberFormatOptions, Array<number>]> = [
  [{}, AMOUNTS],
  [{ signDisplay: "always", useGrouping: false }, AMOUNTS],
  [{ maximumFractionDigits: 2, style: "percent" }, AMOUNTS],
  [{ currency: "USD", style: "currency" }, AMOUNTS],
  [{ currency: "USD", currencySign: "accounting", style: "currency" }, AMOUNTS],
  [{ currency: "CHF", currencyDisplay: "code", style: "currency" }, AMOUNTS],
  // Words with a dot or a hyphen in them, in some of these locales.
  [{ currency: "AED", style: "currency" }, AMOUNTS],
  [{ currency: "BAM", currencyDisplay: "name", style: "currency" }, AMOUNTS],
  [{ style: "unit", unit: "mile-scandinavian", unitDisplay: "long" }, AMOUNTS],
  // Cape Verde writes its currency as the decimal separator.
  [{ currency: "CVE", maximumFractionDigits: 2, style: "currency" }, AMOUNTS],
  [{ style: "unit", unit: "kilometer-per-hour" }, AMOUNTS],
  [{ style: "unit", unit: "percent" }, AMOUNTS],
  // Arabic writes one hour and two hours without a digit, and minus one hour the same as one.
  [{ style: "unit", unit: "hour", unitDisplay: "long" }, AMOUNTS.filter((amount) => amount !== -1)],
  [{ maximumFractionDigits: 8, notation: "scientific" }, AMOUNTS],
  [{ maximumFractionDigits: 8, notation: "engineering" }, AMOUNTS],
  [{ notation: "compact" }, ROUND_AMOUNTS],
  [{ compactDisplay: "long", notation: "compact" }, ROUND_AMOUNTS],
  [{ minimumIntegerDigits: 3, notation: "compact" }, ROUND_AMOUNTS],
  // Its narrow sign is a `K`, as the compact word for a thousand is.
  [{ currency: "MMK", currencyDisplay: "narrowSymbol", notation: "compact", style: "currency" }, ROUND_AMOUNTS],
];

function getPart(format: Intl.NumberFormat, number: number, type: Intl.NumberFormatPartTypes): string | undefined {
  return format.formatToParts(number).find((part) => part.type === type)?.value;
}

describe("createNumberReader", () => {
  describe.each(LOCALES)("%s", (locale) => {
    test("reads back every number that a format writes", () => {
      const misread = FORMATS.flatMap(([options, numbers]) => {
        const format = new Intl.NumberFormat(locale, options);
        const { read } = createNumberReader(format);

        return numbers
          .map((number) => ({ number, options, result: read(format.format(number)), text: format.format(number) }))
          .filter(({ number, result }) => !Object.is(number, result));
      });

      expect(misread).toEqual([]);
    });

    test("lets any character of a formatted number be deleted and typed again", () => {
      const refused = FORMATS.flatMap(([options, numbers]) => {
        const format = new Intl.NumberFormat(locale, options);
        const { canType } = createNumberReader(format);

        return numbers.flatMap((number) => {
          const characters = Array.from(format.format(number));

          return characters
            .map((character, index) => ({
              after: characters.slice(index + 1).join(""),
              before: characters.slice(0, index).join(""),
              // A keyboard has one space for every kind that a locale groups with.
              character: character.replace(/\s/u, " "),
              options,
            }))
            .filter(({ after, before, character }) => !/\p{Cf}/u.test(character) && !canType(character, before, after));
        });
      });

      expect(refused).toEqual([]);
    });

    test.each([
      ["a number", {}, -1249.75],
      ["money", { currency: "USD", style: "currency" }, -1249.75],
      ["a percentage", { maximumFractionDigits: 2, style: "percent" }, -12.4975],
    ] satisfies Array<[string, Intl.NumberFormatOptions, number]>)(
      "takes %s from a plain keyboard",
      (_, options, number) => {
        const { canType, read } = createNumberReader(new Intl.NumberFormat(locale, options));
        // The separator of the locale's own digits, and the one it writes between Latin digits.
        const separators = [{}, { numberingSystem: "latn" }].map((digits) =>
          getPart(new Intl.NumberFormat(locale, { ...options, ...digits }), number, "decimal"),
        );

        for (const separator of new Set(separators)) {
          const typed = `-1249${separator}75`;

          expect(Array.from(typed).every((key, index) => canType(key, typed.slice(0, index), ""))).toBe(true);
          expect(read(typed)).toBe(number);
        }
      },
    );
  });

  test.each([
    ["ar-AE", "AED", "symbol"],
    ["bg-BG", "BGN", "symbol"],
    ["da-DK", "DKK", "symbol"],
    ["es-PA", "PAB", "symbol"],
    // Two dots, which stand side by side without the letter between them.
    ["de-CH", "GNF", "narrowSymbol"],
    ["syr-SY", "SYP", "symbol"],
  ] as const)(
    "reads an amount in %s after a character of its %s sign is deleted",
    (locale, currency, currencyDisplay) => {
      const format = new Intl.NumberFormat(locale, {
        currency,
        currencyDisplay,
        minimumFractionDigits: 2,
        style: "currency",
      });
      const { read } = createNumberReader(format);
      const sign = getPart(format, 1249.5, "currency") ?? "";
      const cutSigns = Array.from(sign, (_, index) => sign.slice(0, index) + sign.slice(index + 1));

      // The dot is what can be taken for a separator.
      expect(sign).toContain(".");
      expect(cutSigns.map((cutSign) => read(format.format(1249.5).replace(sign, cutSign)))).toEqual(
        cutSigns.map(() => 1249.5),
      );
    },
  );

  test("reads a number written with two compact words", () => {
    const format = new Intl.NumberFormat("yrl", { compactDisplay: "long", notation: "compact" });

    expect(createNumberReader(format).read(format.format(2_000_000))).toBe(2_000_000);
  });

  test.each([
    ["a separator that groups in the locale", "de-DE", "1.249", 1249],
    ["a separator that the locale has no use for", "sv-SE", "1249.5", 1249.5],
    ["the same one before the locale's own", "sv-SE", "1.249,5", 1249.5],
    ["the same one twice, where it can only group", "sv-SE", "1.249.500", 1_249_500],
    ["a number that starts with its separator", "en-US", "-.5", -0.5],
    ["a minus sign copied from another text", "en-US", "\u22125", -5],
    ["parentheses for a minus sign", "en-US", "(5)", -5],
    ["full-width digits", "ja-JP", "\uFF11\uFF12\uFF0E\uFF15", 12.5],
  ])("reads %s", (_, locale, text, number) => {
    expect(createNumberReader(new Intl.NumberFormat(locale)).read(text)).toBe(number);
  });

  describe("a number typed the way of another language", () => {
    const JPY = { currency: "JPY", style: "currency" } as const;
    const USD = { currency: "USD", style: "currency" } as const;
    const VND = { currency: "VND", style: "currency" } as const;

    test.each([
      ["en-US", {}, "1,5", 1.5],
      ["en-US", {}, "-0,75", -0.75],
      // No group follows a zero.
      ["en-US", {}, "0,125", 0.125],
      ["en-US", {}, "1249,5", 1249.5],
      ["en-US", {}, "1,249,5", 1249.5],
      ["en-US", {}, "1.249,5", 1249.5],
      ["en-US", {}, "1.500.000", 1_500_000],
      ["en-US", USD, "10,99", 10.99],
      ["en-IN", {}, "1,5", 1.5],
      ["vi-VN", {}, "1.5", 1.5],
      ["vi-VN", {}, "1,249.5", 1249.5],
      ["vi-VN", {}, "1,500,000", 1_500_000],
      ["de-DE", {}, "0.125", 0.125],
      // These two have no use for one of the separators, or for both.
      ["fr-FR", {}, "1.249,5", 1249.5],
      ["fr-FR", {}, "1,249.5", 1249.5],
      ["de-CH", {}, "1,249.5", 1249.5],
      // Money without cents has no decimals to separate.
      ["vi-VN", VND, "25,000", 25_000],
      ["fr-FR", JPY, "25.000", 25_000],
      ["en-US", { maximumFractionDigits: 0 }, "25.000", 25_000],
    ] satisfies Array<[string, Intl.NumberFormatOptions, string, number]>)(
      "can be typed in %s with %o and is what it says: %s",
      (locale, options, text, number) => {
        const { canType, read } = createNumberReader(new Intl.NumberFormat(locale, options));

        expect(Array.from(text).filter((key, index) => !canType(key, text.slice(0, index), ""))).toEqual([]);
        expect(read(text, true)).toBe(number);
      },
    );

    test.each([
      ["en-US", "1,500", 1500],
      ["en-US", "12,345", 12_345],
      ["en-US", "1500,000", 1_500_000],
      ["en-US", "1.500", 1.5],
      ["vi-VN", "1.500", 1500],
      // Someone who goes on typing in a field that starts at zero.
      ["en-US", "01,500", 1500],
      // One more digit behind a group.
      ["en-US", "1,5000", 15_000],
    ])("is a number of %s when it can be one: %s", (locale, text, number) => {
      expect(createNumberReader(new Intl.NumberFormat(locale)).read(text, true)).toBe(number);
    });

    test.each([
      ["en-US", {}, "1,24", 124],
      ["en-US", USD, "$1,24.50", 124.5],
      ["vi-VN", {}, "1.2", 12],
      ["da-DK", { currency: "DKK", style: "currency" }, "1.249,50 k.", 1249.5],
    ] satisfies Array<[string, Intl.NumberFormatOptions, string, number]>)(
      "is not what someone leaves of a text that the format wrote, in %s with %o: %s",
      (locale, options, text, number) => {
        expect(createNumberReader(new Intl.NumberFormat(locale, options)).read(text)).toBe(number);
      },
    );
  });

  test.each([
    ["en-US", "$1,249", true],
    ["en-US", "$1,249,500", true],
    ["en-US", "$249", false],
    ["en-US", "$1,24", false],
    // No group follows a zero.
    ["en-US", "$0,125", false],
    ["en-US", "$1,249.50", false],
    ["vi-VN", "1.249", true],
    ["vi-VN", "249,500", false],
  ])("tells in %s whether each separator has a whole group behind it: %s", (locale, text, isGrouped) => {
    const format = new Intl.NumberFormat(locale, { currency: "USD", style: "currency" });

    expect(createNumberReader(format).isGrouped(text)).toBe(isGrouped);
  });

  test.each(["", "-", ".", "$", "abc"])("finds no number in %j", (text) => {
    expect(createNumberReader(new Intl.NumberFormat("en-US")).read(text)).toBeNaN();
  });

  test.each([
    ["a second decimal separator", "en-US", "1,249.5", ".", ""],
    ["another separator after the decimal one", "sv-SE", "1249,5", ".", ""],
    ["a second separator before any digit", "en-US", ".", ".", ""],
    ["a minus sign after a digit", "en-US", "5", "-", ""],
    ["a second minus sign", "en-US", "-", "-", "5"],
    ["a space where the locale groups with none", "en-US", "1", " ", "249"],
    ["a letter that the format does not write", "en-US", "5", "k", ""],
  ])("refuses %s", (_, locale, before, character, after) => {
    expect(createNumberReader(new Intl.NumberFormat(locale)).canType(character, before, after)).toBe(false);
  });
});
