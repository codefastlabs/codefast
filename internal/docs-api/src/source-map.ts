/** Reads a declaration map (`.d.ts.map`) to find the source line an emitted declaration came from. */

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

const BASE64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

/**
 * Maps a 0-based line of an emitted file to a source file and 1-based line, or `undefined` when nothing maps.
 *
 * @since 0.0.0
 */
export type LineMapper = (line: number) => { readonly file: string; readonly line: number } | undefined;

/**
 * Loads the declaration map beside an emitted `.d.ts`, or returns `undefined` when there is none.
 *
 * @param declarationFile - Absolute path of the `.d.ts` file.
 *
 * @since 0.0.0
 */
export function loadDeclarationMap(declarationFile: string): LineMapper | undefined {
  const mapFile = `${declarationFile}.map`;

  if (!existsSync(mapFile)) {
    return undefined;
  }

  const map = JSON.parse(readFileSync(mapFile, "utf8")) as {
    mappings: string;
    sourceRoot?: string;
    sources: Array<string>;
  };
  const sourceDir = path.resolve(path.dirname(mapFile), map.sourceRoot ?? "");
  const lines = decodeMappings(map.mappings);

  return (line) => {
    const segment = lines[line]?.[0];

    if (segment === undefined) {
      return undefined;
    }

    const source = map.sources[segment.source];

    return source === undefined ? undefined : { file: path.resolve(sourceDir, source), line: segment.sourceLine + 1 };
  };
}

interface Segment {
  readonly source: number;
  readonly sourceLine: number;
}

/**
 * Decodes the `mappings` field of a version 3 source map into the first source-bearing segments of each line.
 *
 * @since 0.0.0
 */
export function decodeMappings(mappings: string): ReadonlyArray<ReadonlyArray<Segment>> {
  const lines: Array<Array<Segment>> = [];
  let source = 0;
  let sourceLine = 0;

  for (const line of mappings.split(";")) {
    const segments: Array<Segment> = [];

    for (const encoded of line.split(",")) {
      if (encoded === "") {
        continue;
      }

      const fields = decodeVlq(encoded);

      if (fields.length >= 4) {
        source += fields[1] ?? 0;
        sourceLine += fields[2] ?? 0;
        segments.push({ source, sourceLine });
      }
    }

    lines.push(segments);
  }

  return lines;
}

function decodeVlq(encoded: string): ReadonlyArray<number> {
  const values: Array<number> = [];
  let value = 0;
  let shift = 0;

  for (const char of encoded) {
    const digit = BASE64.indexOf(char);

    value += (digit & 31) << shift;

    if (digit & 32) {
      shift += 5;
    } else {
      values.push(value & 1 ? -(value >>> 1) : value >>> 1);
      value = 0;
      shift = 0;
    }
  }

  return values;
}
