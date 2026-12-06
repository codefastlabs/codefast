/**
 * The net growth of the derived docs between a base commit and the working tree.
 */

import { isDerivedDoc } from "#audit/docs/domain/doc-zones";

/**
 * How many lines one derived doc gained, net, against the base.
 *
 * @since 0.17.0
 */
export interface DocGrowth {
  readonly file: string;
  readonly netLines: number;
}

/**
 * Reads `git diff --numstat` output into each derived doc's net growth, passing over binary entries and other files.
 *
 * @since 0.17.0
 */
export function derivedDocGrowth(numstat: string): Array<DocGrowth> {
  const growth: Array<DocGrowth> = [];
  for (const line of numstat.split("\n")) {
    const match = /^(\d+)\t(\d+)\t(.+)$/.exec(line);
    if (match === null) {
      continue;
    }
    const [, added = "0", deleted = "0", file = ""] = match;
    if (isDerivedDoc(file)) {
      growth.push({ file, netLines: Number(added) - Number(deleted) });
    }
  }
  return growth;
}

/**
 * The growth a budget is judged on: the net lines across every derived doc, and the file that grew most.
 *
 * @since 0.17.0
 */
export interface GrowthTotal {
  readonly netLines: number;
  readonly largest: DocGrowth | undefined;
}

/**
 * Sums the growth of every derived doc and names the one that grew most.
 *
 * @since 0.17.0
 */
export function totalGrowth(growth: ReadonlyArray<DocGrowth>): GrowthTotal {
  let largest: DocGrowth | undefined;
  let netLines = 0;
  for (const entry of growth) {
    netLines += entry.netLines;
    if (largest === undefined || entry.netLines > largest.netLines) {
      largest = entry;
    }
  }
  return { netLines, largest };
}
