import type { NumberReader } from "#lib/number-reader";
import { createNumberReader } from "#lib/number-reader";

/**
 * The most decimals that every browser writes.
 */
const MOST_DECIMALS = 20;

/**
 * More digits than people type. A number with more of them is a fraction such as a third, which an app has worked out.
 */
const MOST_DIGITS = 12;

/**
 * Both ways between a number and its text in a field.
 *
 * @since 0.20.0
 */
interface NumberText extends NumberReader {
  /**
   * Returns a number with no more decimals than the options allow, as money has its cents.
   */
  round: (value: number) => number;

  /**
   * Returns the text of a number.
   */
  write: (value: number) => string;
}

/**
 * Creates the way from a number to its text and back.
 *
 * @remarks
 * `Intl` cuts a number to three decimals and a percentage to none when the options do not say how many. That would hide
 * what someone typed, so the text then has every decimal of a number, unless that is a long fraction.
 *
 * @since 0.20.0
 */
function createNumberText(locale: string | undefined, options: Intl.NumberFormatOptions): NumberText {
  const { maximumFractionDigits, maximumSignificantDigits, minimumSignificantDigits, notation, style } = options;
  // A compact format shortens a number on purpose, so what it leaves out is not lost.
  const isShortened = notation !== undefined && notation !== "standard";
  const isRounded =
    !isShortened &&
    // A currency says how many decimals it has.
    (style === "currency" ||
      (maximumFractionDigits ?? maximumSignificantDigits ?? minimumSignificantDigits) !== undefined);
  const isWhole = !isShortened && !isRounded;
  const format = new Intl.NumberFormat(
    locale,
    isWhole ? { ...options, maximumFractionDigits: MOST_DECIMALS } : options,
  );
  const reader = createNumberReader(format);
  let shortFormat: Intl.NumberFormat | undefined;

  const write = (value: number): string => {
    if (!isWhole || Number.isInteger(value)) {
      return format.format(value);
    }

    // A double is only sure of this many digits: more of them are the drift of a sum someone else made.
    const sureValue = Number(value.toPrecision(15));

    if (sureValue.toExponential().replaceAll(/e.*|\D/g, "").length <= MOST_DIGITS) {
      return format.format(sureValue);
    }

    shortFormat ??= new Intl.NumberFormat(locale, options);

    return shortFormat.format(value);
  };

  return {
    ...reader,
    round: (value) => (isRounded ? reader.read(write(value)) : value),
    write,
  };
}

export { createNumberText };
export type { NumberText };
