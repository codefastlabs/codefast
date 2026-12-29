import { describe, expect, test } from "vitest";

import { createNumberText } from "#lib/number-text";

const COMPACT = { notation: "compact" } as const;
const PERCENT = { style: "percent" } as const;
const USD = { currency: "USD", style: "currency" } as const;

describe("createNumberText", () => {
  test.each([
    ["every decimal of a plain number", {}, 10.762622, "10.762622"],
    ["every decimal of a very small one", {}, 0.000_000_1, "0.0000001"],
    ["every decimal of a percentage", PERCENT, 0.125, "12.5%"],
    ["every decimal of a unit", { style: "unit", unit: "kilogram" }, 72.12345, "72.12345 kg"],
    ["at least the decimals that the options ask for", { minimumFractionDigits: 2 }, 1.5, "1.50"],
    ["a sum without its drift", {}, 0.1 + 0.2, "0.3"],
    ["a sum of large amounts without its drift", {}, 300_000.300_000_000_05, "300,000.3"],
    ["the start of a third", {}, 10 / 3, "3.333"],
    ["the start of a third of a percentage", PERCENT, 1 / 3, "33%"],
    ["the cents of an amount", USD, 10.762622, "$10.76"],
    ["the decimals that the options allow", { maximumFractionDigits: 1 }, 10.762622, "10.8"],
    ["the digits that the options allow", { maximumSignificantDigits: 3 }, 10.762622, "10.8"],
    ["a compact number", COMPACT, 1234, "1.2K"],
  ] satisfies Array<[string, Intl.NumberFormatOptions, number, string]>)("writes %s", (_, options, number, text) => {
    expect(createNumberText("en-US", options).write(number)).toBe(text);
  });

  test.each([
    ["an amount to its cents", USD, -10.005, -10.01],
    ["an amount that has no cents", { currency: "JPY", style: "currency" }, 1500.5, 1501],
    ["to the decimals that the options allow", { maximumFractionDigits: 0, style: "percent" }, 0.125, 0.13],
    ["to the nickel", { ...USD, maximumFractionDigits: 2, roundingIncrement: 5 }, 1.23, 1.25],
    ["no plain number", {}, 10.762622, 10.762622],
    ["no number that it only shows the start of", {}, 10.776_531_954_738_23, 10.776_531_954_738_23],
    ["no number that it shortens on purpose", COMPACT, 1234, 1234],
  ] satisfies Array<[string, Intl.NumberFormatOptions, number, number]>)("rounds %s", (_, options, number, rounded) => {
    expect(createNumberText("en-US", options).round(number)).toBe(rounded);
  });

  test("reads what it writes", () => {
    const { read, write } = createNumberText("de-DE", { ...USD, currency: "EUR" });

    expect(read(write(1249.5))).toBe(1249.5);
  });
});
