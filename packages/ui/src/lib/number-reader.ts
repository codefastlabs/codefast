/**
 * What a plain keyboard has for a number in any locale, and the minus sign that copied text can hold. A `.` is the
 * decimal separator, and a `,` the one between groups when it is a point or a comma, which other locales write the other
 * way round. A `?` is one that the locale has no use for. It stands for the decimal one unless the text shows that it
 * groups.
 */
const COMMON_MEANINGS: ReadonlyArray<[string, string]> = [
  ["-", "-"],
  ["\u2212", "-"],
  ["(", "-"],
  [")", " "],
  ["%", " "],
  [".", "?"],
  [",", "?"],
];

/**
 * Separators that touch no digit, which are left over from a word such as `kr.` that someone has cut into. In a text
 * without a digit only a single one is, since a second one is a mistake.
 */
const LEFT_OVER_SEPARATORS = /(?<![\d.,?])(?:[.,?]|(?<=\d.*)[.,?]+|[.,?]+(?=.*\d))(?![\d.,?])/g;

/**
 * A text whose last separator can be the decimal one of another locale, though it is the one between groups here: one or
 * two digits follow it, as in `1,5` and `1,249,50`, or it comes after a zero. Three digits are a group.
 */
const TRAILING_DECIMALS = /^-*(?:0*,\d+|\d*(?:,\d{3})*,\d{1,2})$/;

/**
 * A number with the separators of another locale all over: `1.249,5` or `1.500.000` where the decimal one is a point.
 */
const OTHER_WAY_ROUND = /^-*0*[1-9]\d{0,2}(?:(?:\.\d{3})+[,?]\d+|(?:\.\d{3}){2,})$/;

/**
 * A number whose only separator is one of another locale before three digits, as in `25.000`. It is a decimal one, unless
 * the format writes no decimals.
 */
const THREE_DIGITS_LAST = /^-*0*[1-9]\d{0,2}[.?]\d{3}$/;

/**
 * Digits with a whole group after each separator, which none has after a zero.
 */
const WHOLE_GROUPS = /^-*0*[1-9]\d*(?:,\d{3})+$/;

/**
 * The parts of a number whose symbols are the same whatever the number.
 */
const NUMERIC_PARTS = new Set<Intl.NumberFormatPartTypes>([
  "decimal",
  "exponentInteger",
  "exponentMinusSign",
  "fraction",
  "group",
  "integer",
  "minusSign",
]);

/**
 * The digits that, times the powers of ten, show every plural form of a currency, a unit or a compact word, and what
 * the format writes around a negative number.
 */
const SAMPLE_DIGITS = [0, 1, -1, 1.1, 2, 3, 6];

/**
 * A number as far as someone has typed it, which can turn out to have the separators of another locale.
 */
const UNFINISHED_NUMBER = /^-?(?:\d*[.?]?\d*(?:e-?\d*)?|0*[1-9]\d{0,2}(?:[.?]\d{3})+[.?]\d*)$/;

/**
 * The way back from the text of an `Intl.NumberFormat` to its number, also after someone has typed over that text.
 *
 * @since 0.19.0
 */
interface NumberReader {
  /**
   * Returns whether a character can be typed between two pieces of the text: any that the format writes or a plain
   * keyboard has for it, but a decimal separator or a minus sign only where a number takes one.
   */
  canType: (character: string, before: string, after: string) => boolean;

  /**
   * Returns whether each separator between groups in a text has a whole group after it.
   */
  isGrouped: (text: string) => boolean;

  /**
   * Returns the number a text stands for, or `NaN` if it holds none. A separator that someone typed can be the decimal
   * one of another locale, where the same text is otherwise what they left of a group that the format wrote.
   */
  read: (text: string, hasTypedSeparator?: boolean) => number;
}

/**
 * What a format writes, and what each piece of it means to the number.
 */
interface NumberSymbols {
  /**
   * The power of ten that a text stands for before its compact words add theirs
   */
  basePower: number;

  /**
   * Every character that the format writes or a plain keyboard has for it
   */
  characters: Set<string>;

  /**
   * Whether the format writes decimals, which it does not for money without cents
   */
  hasDecimals: boolean;

  /**
   * Whether the minus sign comes after the digits
   */
  isMinusLast: boolean;

  /**
   * The digits, separators and signs, each as `Number` reads it
   */
  meanings: Map<string, string>;

  /**
   * Matches one symbol, or one character that is none
   */
  pattern: RegExp;

  /**
   * The powers of ten that compact words such as `K` and `million` stand for
   */
  powers: Map<string, number>;

  /**
   * The numbers written without a digit, as Arabic writes one hour
   */
  spelled: Map<string, number>;
}

/**
 * Drops the direction marks, which nobody sees, and turns no-break spaces and full-width digits into plain ones.
 */
function toPlainText(text: string): string {
  return text.normalize("NFKC").replaceAll(/\p{Cf}/gu, "");
}

/**
 * Collects the symbols of a format from the parts it writes.
 */
function collectSymbols(format: Intl.NumberFormat): NumberSymbols {
  const { currency, locale, maximumFractionDigits, notation, numberingSystem, style } = format.resolvedOptions();
  const percentPower = style === "percent" ? -2 : 0;
  const meanings = new Map(COMMON_MEANINGS);
  const powers = new Map<string, number>();
  const spelled = new Map<string, number>();
  const words = new Set<string>();

  // A plain keyboard types Latin digits, with the separators that the locale writes between those.
  for (const system of new Set(["latn", numberingSystem])) {
    // The separators of an amount of money are not always those of a plain number.
    const parts = new Intl.NumberFormat(locale, {
      ...(currency === undefined ? {} : { currency, style: "currency" }),
      minimumFractionDigits: 1,
      numberingSystem: system,
      useGrouping: true,
    }).formatToParts(-9_876_543_210.5);
    let digit = 9;

    for (const { type, value } of parts) {
      const symbol = toPlainText(value);

      if (type === "integer") {
        for (const character of symbol) {
          meanings.set(character, String(digit--));
        }
      } else if (type === "group") {
        meanings.set(symbol, /[.,]/.test(symbol) ? "," : " ");
      } else if (type === "decimal") {
        meanings.set(symbol, ".");
      } else if (type === "minusSign") {
        meanings.set(symbol, "-");
      }
    }
  }

  for (let exponent = 0; exponent <= 15; exponent++) {
    for (const digits of SAMPLE_DIGITS) {
      const sample = Number(`${digits}e${exponent}`);
      const parts = format.formatToParts(sample);
      const text = toPlainText(parts.map(({ value }) => value).join(""));
      const integer = toPlainText(parts.flatMap(({ type, value }) => (type === "integer" ? value : [])).join(""))
        // The digits of any script as Latin ones.
        .replaceAll(/./gsu, (character) => meanings.get(character) ?? "");
      let hiddenPower = exponent - percentPower - (String(Number(integer)).length - 1);

      if (integer === "" && !spelled.has(text)) {
        spelled.set(text, sample);
      }

      for (const { type, value } of parts) {
        const symbol = toPlainText(value);

        if (type === "exponentSeparator") {
          meanings.set(symbol, "e");
        } else if (type === "compact") {
          // Two compact words in one text share the power between them.
          const power = powers.get(symbol) ?? hiddenPower;

          powers.set(symbol, power);
          hiddenPower -= power;
        } else if (!NUMERIC_PARTS.has(type)) {
          words.add(symbol);
        }
      }
    }
  }

  const negative = format.formatToParts(-1).map(({ type }) => type);
  const symbols = [...new Set([...meanings.keys(), ...powers.keys(), ...words])].filter(Boolean);
  // The longest first, so that a currency with a dot or a hyphen in it is one word, not a separator or a sign.
  const alternatives = symbols.toSorted((a, b) => b.length - a.length).map((symbol) => RegExp.escape(symbol));

  return {
    // A currency can look like a compact word, as the `K` of Myanmar does, and every text has it once.
    basePower: percentPower - [...words].reduce((sum, word) => sum + (powers.get(word) ?? 0), 0),
    characters: new Set(symbols.join("")),
    // A compact format can write some although its options say none.
    hasDecimals: maximumFractionDigits !== 0 || notation !== "standard",
    isMinusLast: negative.lastIndexOf("minusSign") > negative.lastIndexOf("integer"),
    meanings,
    pattern: new RegExp([...alternatives, "."].join("|"), "gs"),
    powers,
    spelled,
  };
}

/**
 * Creates the reader of a number format, whatever its locale and options.
 *
 * @remarks Collects the symbols when they are first needed, since most fields are only looked at.
 *
 * @since 0.19.0
 */
function createNumberReader(format: Intl.NumberFormat): NumberReader {
  let collected: NumberSymbols | undefined;
  const getSymbols = (): NumberSymbols => (collected ??= collectSymbols(format));

  /**
   * Writes a text in the notation of `Number`, less the power of ten that its words stand for.
   */
  const transcribe = (text: string): { notation: string; power: number } => {
    const { basePower, isMinusLast, meanings, pattern, powers } = getSymbols();
    let power = basePower;

    const notation = toPlainText(text)
      .replaceAll(pattern, (symbol) => {
        power += powers.get(symbol) ?? 0;

        return meanings.get(symbol) ?? " ";
      })
      .replaceAll(LEFT_OVER_SEPARATORS, "")
      .replaceAll(" ", "");

    return { notation: isMinusLast ? notation.replace(/^(.*\d.*)-$/, "-$1") : notation, power };
  };

  const read = (text: string, hasTypedSeparator = false): number => {
    const { notation, power } = transcribe(text);
    let separated = notation;

    if (OTHER_WAY_ROUND.test(notation)) {
      separated = notation.replaceAll(".", "").replace(/[,?]/, ".");
    } else if (THREE_DIGITS_LAST.test(notation) && !getSymbols().hasDecimals) {
      separated = notation.replace(/[.?]/, "");
    } else if (hasTypedSeparator && TRAILING_DECIMALS.test(notation)) {
      separated = notation.replace(/,(?=\d+$)/, ".");
    }

    separated = separated.replaceAll(",", "");

    // Only a group separator comes twice, or next to a decimal one.
    const isGrouping = /\.|\?.*\?/.test(separated);
    const match = /^(-)*(\d+\.?\d*|\.\d+)(?:e(-?\d+))?/.exec(separated.replaceAll("?", isGrouping ? "" : "."));

    if (!match) {
      return getSymbols().spelled.get(toPlainText(text)) ?? Number.NaN;
    }

    const [, sign = "", digits = "", exponent = "0"] = match;

    // Moving the point in the text is exact, where dividing by a hundred leaves floating-point drift.
    return Number(`${sign}${digits}e${Number(exponent) + power}`);
  };

  return {
    canType: (character, before, after) => {
      const { characters, meanings } = getSymbols();
      const symbol = toPlainText(character);

      if (/[-.?e]/.test(meanings.get(symbol) ?? "")) {
        return UNFINISHED_NUMBER.test(transcribe(before + character + after).notation.replaceAll(",", ""));
      }

      // One character can stand for two plain ones, as the Armenian `և` does.
      return new Set(symbol).isSubsetOf(characters);
    },
    isGrouped: (text) => WHOLE_GROUPS.test(transcribe(text).notation),
    read,
  };
}

export { createNumberReader };
export type { NumberReader };
