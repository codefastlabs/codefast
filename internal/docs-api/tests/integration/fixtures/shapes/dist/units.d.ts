export type { Shape } from "./shape.js";
/** A length unit. */
export type Unit = "px" | "rem";
/** How to convert a length. */
export type ConvertOptions = {
  /** The unit to convert to. */
  readonly to?: Unit | undefined;
};
/**
 * The root font size.
 * @internal
 */
export declare const ROOT_SIZE: number;
