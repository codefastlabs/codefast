import type { Filesystem } from "#core/filesystem/filesystem";
import { walkFiles } from "#core/workspace/walk-files";

/**
 * Whether a path names an MDX file, whose links and comments differ from markdown's.
 *
 * @since 0.19.0
 */
export function isMdxFile(filePath: string): boolean {
  return filePath.endsWith(".mdx");
}

/**
 * Whether a path names a markdown or MDX file.
 *
 * @since 0.19.0
 */
export function isMarkdownFile(filePath: string): boolean {
  return filePath.endsWith(".md") || isMdxFile(filePath);
}

/**
 * Every markdown and MDX file under a root, skipping build output and vendored trees.
 *
 * @since 0.5.0
 */
export function walkMarkdownFiles(rootDirectoryPath: string, fs: Filesystem): Array<string> {
  return walkFiles(rootDirectoryPath, fs, isMarkdownFile);
}
