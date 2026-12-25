import type { Box } from "#box";

export type { Box } from "#box";

/** Opens a box. */
export function open(box: Box): string {
  return box.label;
}
