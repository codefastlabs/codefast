import type { NavNode } from "@internal/docs-content/collect";
import { Link } from "@tanstack/react-router";
import type { JSX } from "react";
import { manifest } from "virtual:docs-content/pages";

const LINK_CLASS =
  "flex min-h-8 items-center rounded-md px-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground aria-[current=page]:bg-muted aria-[current=page]:font-medium aria-[current=page]:text-foreground max-lg:min-h-11";

function NavList({
  depth,
  nodes,
  onNavigate,
}: {
  readonly depth: number;
  readonly nodes: ReadonlyArray<NavNode>;
  readonly onNavigate: (() => void) | undefined;
}): JSX.Element {
  return (
    <ul className={depth > 0 ? "flex flex-col gap-0.5 border-s border-border ps-2" : "flex flex-col gap-4"}>
      {nodes.map((node) =>
        node.type === "page" ? (
          <li key={node.url}>
            <Link activeOptions={{ exact: true }} className={LINK_CLASS} to={node.url} onClick={onNavigate}>
              {node.title}
            </Link>
          </li>
        ) : (
          <li key={node.name} className="flex flex-col gap-1">
            {node.url === undefined ? (
              <span className="px-2 text-xs font-semibold tracking-wide text-foreground uppercase">{node.title}</span>
            ) : (
              <Link
                activeOptions={{ exact: true }}
                className="px-2 text-xs font-semibold tracking-wide text-foreground uppercase hover:underline"
                to={node.url}
                onClick={onNavigate}
              >
                {node.title}
              </Link>
            )}
            <NavList depth={depth + 1} nodes={node.children} onNavigate={onNavigate} />
          </li>
        ),
      )}
    </ul>
  );
}

/**
 * Props for {@link DocsNav}.
 */
export interface DocsNavProps {
  readonly className?: string | undefined;
  /** Closes a containing sheet after a link is followed. */
  readonly onNavigate?: (() => void) | undefined;
}

/**
 * The docs tree from `meta.json`, without the site's home page, which the package bar's Overview tab already links.
 */
export function DocsNav({ className, onNavigate }: DocsNavProps): JSX.Element | null {
  const nodes = manifest.tree.filter((node) => node.type === "folder" || node.url !== "/");

  if (nodes.length === 0) {
    return null;
  }

  return (
    <nav aria-label="Docs" className={className}>
      <NavList depth={0} nodes={nodes} onNavigate={onNavigate} />
    </nav>
  );
}
