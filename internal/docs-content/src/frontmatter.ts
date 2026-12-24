import type { Root } from "mdast";
import type { VFile } from "vfile";
import { parse as parseYaml } from "yaml";
import * as z from "zod";

/**
 * A page's validated frontmatter.
 *
 * @since 0.0.1
 */
export interface Frontmatter {
  /** Exports the page is about, shown as chips beside its title and matched by an index's filter. */
  apis?: Array<string> | undefined;
  /** The page in a sentence or two of plain text: the meta description, search and `llms.txt`. */
  description: string;
  /** The description as written, set only when `backtick` spans in it name code: what the page header shows. */
  lead?: string | undefined;
  /** Outside references the page header lists, such as the upstream primitive's docs. */
  links?: Array<{ href: string; label: string }> | undefined;
  title: string;
}

/**
 * The frontmatter a page is written with: what the page header, `<title>`, search and `llms.txt` show.
 *
 * @since 0.0.1
 */
export const frontmatterSchema: z.ZodType<Omit<Frontmatter, "lead">> = z.strictObject({
  apis: z.array(z.string().min(1)).min(1).optional(),
  description: z.string().min(1),
  links: z
    .array(
      z.strictObject({
        href: z.url({ protocol: /^https$/ }),
        label: z.string().min(1),
      }),
    )
    .optional(),
  title: z.string().min(1),
});

/**
 * Reads and validates the `yaml` node at the top of a page, failing the file with its position; code spans in its
 * description stay in `lead` alone.
 *
 * @since 0.0.1
 */
export function readFrontmatter(tree: Root, file: VFile): Frontmatter {
  const node = tree.children[0];

  if (node?.type !== "yaml") {
    return file.fail("A docs page starts with YAML frontmatter (title, description)", tree, "docs-guard:frontmatter");
  }

  let data: unknown;

  try {
    data = parseYaml(node.value);
  } catch (error) {
    return file.fail(`Frontmatter is not valid YAML: ${String(error)}`, node, "docs-guard:frontmatter");
  }

  const result = frontmatterSchema.safeParse(data);

  if (!result.success) {
    return file.fail(`Frontmatter:\n${z.prettifyError(result.error)}`, node, "docs-guard:frontmatter");
  }

  const { description } = result.data;

  return description.includes("`")
    ? { ...result.data, description: description.replaceAll("`", ""), lead: description }
    : result.data;
}
