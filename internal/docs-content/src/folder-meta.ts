/** The `meta.json` beside each folder's pages. */

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import * as z from "zod";

/**
 * A folder's title, and the order of its pages and subfolders.
 *
 * @since 0.0.1
 */
export interface FolderMeta {
  /** One line on what the folder holds, shown under its heading on the section's index page. */
  description?: string | undefined;
  pages: Array<string>;
  title?: string | undefined;
}

const folderMetaSchema: z.ZodType<FolderMeta> = z.strictObject({
  description: z.string().min(1).optional(),
  pages: z.array(z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "a page or folder name in kebab-case")).min(1),
  title: z.string().min(1).optional(),
});

/**
 * Reads the `meta.json` of `folder`; `undefined` when it has none.
 *
 * @param folder - Absolute path of a folder of pages.
 * @param docsDir - The `docs/` folder, which an error names the file from; its whole path without it.
 *
 * @throws When the file does not fit its schema.
 *
 * @since 0.0.2
 */
export function readFolderMeta(folder: string, docsDir?: string): FolderMeta | undefined {
  const file = path.join(folder, "meta.json");

  if (!existsSync(file)) {
    return undefined;
  }

  const result = folderMetaSchema.safeParse(JSON.parse(readFileSync(file, "utf8")));

  if (!result.success) {
    throw new Error(
      `${docsDir === undefined ? file : path.relative(docsDir, file)}:\n${z.prettifyError(result.error)}`,
    );
  }

  return result.data;
}
