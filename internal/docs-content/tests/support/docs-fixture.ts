import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

/**
 * A `docs/` folder written to a temporary directory; `files` maps paths under `docs/` to their contents.
 */
export interface DocsFixture {
  readonly docsDir: string;
  readonly root: string;
  readonly remove: () => void;
}

export function writeDocsFixture(files: Readonly<Record<string, string>>): DocsFixture {
  // The real path: Vite resolves modules through symlinks such as macOS /var → /private/var.
  const root = realpathSync(mkdtempSync(path.join(tmpdir(), "docs-content-")));
  const docsDir = path.join(root, "docs");

  for (const [relative, contents] of Object.entries(files)) {
    const file = path.join(docsDir, relative);

    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, contents);
  }

  return {
    docsDir,
    remove: () => {
      rmSync(root, { force: true, recursive: true });
    },
    root,
  };
}

/**
 * A page's source: frontmatter, then `body`.
 */
export function page(title: string, body = "Body."): string {
  return `---\ntitle: ${title}\ndescription: About ${title}.\n---\n\n${body}\n`;
}

/**
 * A `meta.json` listing `pages`, with a folder title when given.
 */
export function meta(pages: ReadonlyArray<string>, title?: string): string {
  return JSON.stringify(title === undefined ? { pages } : { pages, title });
}

export const BUTTON_DEMO = 'export default function ButtonDemo() {\n  return "demo";\n}\n';
