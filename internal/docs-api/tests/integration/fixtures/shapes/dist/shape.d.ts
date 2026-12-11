/**
 * Something with a name.
 *
 * @since 1.0.0
 */
export interface Named {
  /** The shape's name. */
  readonly name: string;
}
/**
 * A square, measured by its side.
 *
 * @remarks Sides are in `px`; see {@link area}.
 *
 * @since 1.1.0
 */
export interface Square extends Named, Iterable<number> {
  side: number;
  label?: string;
  scale(factor: number): Square;
  rotate(degrees: number): Square;
}
/**
 * Computes the area of a square.
 *
 * @param square - The square to measure.
 * @returns The area, in square `px`.
 * @throws RangeError when the side is negative.
 * @example
 * ```ts
 * area({ name: "a", side: 2 });
 * ```
 */
export declare function area(square: Square): number;
/** Builds shapes. */
export interface Shape {
  readonly kind: "square";
}
export declare const Shape: {
  square(side: number): Square;
};
//# sourceMappingURL=shape.d.ts.map
