/** The authored outline (`docs/api.json`) that groups a package's exports into API pages. */

import { readFileSync } from "node:fs";

import * as z from "zod";

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * One API page in the outline.
 *
 * @since 0.0.0
 */
export interface ApiOutlinePage {
  readonly description: string;
  /** Export names placed on this page, whatever module declares them. */
  readonly exports?: ReadonlyArray<string> | undefined;
  /**
   * The page's exports the API overview names on its row, in order; without it, the first four, values before types.
   */
  readonly leading?: ReadonlyArray<string> | undefined;
  /** Emitted modules (`container/container`) whose exports land here unless an explicit `exports` places them. */
  readonly modules?: ReadonlyArray<string> | undefined;
  readonly slug: string;
  readonly title: string;
}

/**
 * A parsed `docs/api.json`.
 *
 * @since 0.0.0
 */
export interface ApiOutline {
  readonly $schema?: string | undefined;
  readonly categories: ReadonlyArray<{ readonly pages: ReadonlyArray<ApiOutlinePage>; readonly title: string }>;
  /** `package.json#exports` keys the reference reads; defaults to the root entry. */
  readonly entries?: ReadonlyArray<string> | undefined;
  /**
   * A line for each prop that libraries leave without a comment and that means the same on every part, such as
   * `asChild`. It is written as a comment is, in Markdown and with an `@defaultValue` at its end.
   */
  readonly libraryProps?: Readonly<Record<string, string>> | undefined;
  /** Whether an export is imported from the subpath of its own module, as `@codefast/ui/button` is, not from an entry. */
  readonly subpaths?: boolean | undefined;
}

const outlinePage = z.strictObject({
  description: z.string().min(1),
  exports: z.array(z.string().min(1)).optional(),
  leading: z.array(z.string().min(1)).min(1).optional(),
  modules: z.array(z.string().min(1)).optional(),
  slug: z.string().regex(SLUG),
  title: z.string().min(1),
});

/**
 * The schema of a package's `docs/api.json`.
 *
 * @since 0.0.0
 */
export const apiOutlineSchema: z.ZodType<ApiOutline> = z.strictObject({
  $schema: z.string().optional(),
  categories: z.array(z.strictObject({ pages: z.array(outlinePage).min(1), title: z.string().min(1) })).min(1),
  entries: z.array(z.string().min(1)).optional(),
  libraryProps: z.record(z.string().min(1), z.string().min(1)).optional(),
  subpaths: z.boolean().optional(),
});

/**
 * Reads and validates an outline file.
 *
 * @throws Error naming the file and every schema problem when the outline is invalid.
 *
 * @since 0.0.0
 */
export function readOutline(file: string): ApiOutline {
  const parsed = apiOutlineSchema.safeParse(JSON.parse(readFileSync(file, "utf8")));

  if (!parsed.success) {
    throw new Error(`docs-api: ${file} is not a valid API outline:\n${z.prettifyError(parsed.error)}`);
  }

  return parsed.data;
}
