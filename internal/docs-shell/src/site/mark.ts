/**
 * One tile of the mark, 24 units wide with corners of 6, by its place on the mark's grid of 64 units.
 *
 * @since 0.0.5
 */
export interface MarkTile {
  /** Which of the mark's two colors fills it. */
  readonly fill: "ink" | "lead";
  readonly opacity: number;
  readonly x: number;
  readonly y: number;
}

/**
 * The mark's four tiles. Those of a small mark, 32px or less, are drawn stronger beside the lead, or the last one would
 * not be seen.
 *
 * @since 0.0.5
 */
export function markTiles(isSmall: boolean): readonly [lead: MarkTile, ...rest: Array<MarkTile>] {
  const [pair, last] = isSmall ? [0.5, 0.25] : [0.4, 0.15];

  return [
    { fill: "lead", opacity: 1, x: 4, y: 4 },
    { fill: "ink", opacity: pair, x: 36, y: 4 },
    { fill: "ink", opacity: pair, x: 4, y: 36 },
    { fill: "ink", opacity: last, x: 36, y: 36 },
  ];
}
