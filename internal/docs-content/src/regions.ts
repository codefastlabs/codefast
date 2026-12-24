/** Reads the `// #region` spans a shown source file marks; a stylesheet marks them as `/* #region … *\/`. */

const REGION_START = /^\s*(?:\/\/|\/\*) #region\s+(?=\S)/;
const REGION_END = /^\s*(?:\/\/|\/\*) #endregion\b/;
/** What closes a stylesheet's marker, after the last name it lists. */
const COMMENT_END = "*/";

/**
 * A source file split into what a page shows: the whole file without its markers, and each named region.
 *
 * @since 0.0.1
 */
export interface SourceRegions {
  /** Each region's code, dedented, in the order its first span opens. */
  readonly regions: ReadonlyMap<string, string>;
  /** The whole file with every region marker line removed. */
  readonly whole: string;
}

/**
 * Splits `source` at its `// #region <name>…` and `// #endregion` markers, or the same in `/* … *\/` comments.
 *
 * @remarks
 * A marker may name several regions, so lines two excerpts share are written once, and a region may be marked in several
 * spans; its code is its spans in file order, each dedented, joined by a blank line. Spans may nest.
 *
 * @throws Error when a marker is left unclosed or closes nothing.
 *
 * @since 0.0.1
 */
export function readRegions(source: string): SourceRegions {
  const spans = new Map<string, Array<Array<string>>>();
  const open: Array<ReadonlyArray<Array<string>>> = [];
  const whole: Array<string> = [];

  for (const line of source.split("\n")) {
    const start = REGION_START.exec(line);

    if (start !== null) {
      const names = namesOf(line.slice(start[0].length));

      open.push(
        names.map((name) => {
          const span: Array<string> = [];
          const list = spans.get(name) ?? [];

          list.push(span);
          spans.set(name, list);

          return span;
        }),
      );
      continue;
    }

    if (REGION_END.test(line)) {
      if (open.pop() === undefined) {
        throw new Error("An #endregion closes no #region");
      }

      continue;
    }

    whole.push(line);

    for (const group of open) {
      for (const span of group) {
        span.push(line);
      }
    }
  }

  if (open.length > 0) {
    throw new Error("A #region is never closed by an #endregion");
  }

  return {
    regions: new Map([...spans].map(([name, list]) => [name, list.map(dedent).join("\n\n")])),
    whole: whole.join("\n").trimEnd(),
  };
}

/**
 * The code of one region of `source`.
 *
 * @throws Error naming `file` when the region is not marked.
 *
 * @since 0.0.1
 */
export function regionOf(source: string, region: string, file: string): string {
  const code = readRegions(source).regions.get(region);

  if (code === undefined) {
    throw new Error(`${file} has no region "${region}" (// #region ${region} … // #endregion)`);
  }

  return code;
}

/** The names a marker lists, without the end of the comment it is in. */
function namesOf(marker: string): ReadonlyArray<string> {
  const listed = marker.trimEnd();

  return (listed.endsWith(COMMENT_END) ? listed.slice(0, -COMMENT_END.length).trimEnd() : listed).split(/\s+/);
}

function dedent(lines: ReadonlyArray<string>): string {
  const indent = Math.min(
    ...lines.filter((line) => line.trim() !== "").map((line) => /^\s*/.exec(line)?.[0].length ?? 0),
  );

  return lines
    .map((line) => line.slice(Number.isFinite(indent) ? indent : 0))
    .join("\n")
    .trim();
}
