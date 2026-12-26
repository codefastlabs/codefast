import type { NavFolder, NavNode } from "@internal/docs-content/manifest";
import type { ManifestPage } from "@internal/docs-content/manifest";
import { useLocation } from "@tanstack/react-router";
import type { JSX } from "react";
import { manifest } from "virtual:docs-content/pages";

import { CAPTION_CODE_CLASS } from "#components/code/code-styles";
import type { IndexGroup, IndexItem } from "#components/filtered-index";
import { FilteredIndex } from "#components/filtered-index";
import { pageLabel } from "#page-kind";

function findFolder(nodes: ReadonlyArray<NavNode>, url: string): NavFolder | undefined {
  for (const node of nodes) {
    if (node.type === "folder") {
      if (node.url === url) {
        return node;
      }

      const nested = findFolder(node.children, url);

      if (nested !== undefined) {
        return nested;
      }
    }
  }

  return undefined;
}

function itemOf(page: ManifestPage): IndexItem {
  return {
    chips: page.apis ?? [],
    summary: page.description,
    summaryText: page.description,
    title: pageLabel(page),
    url: page.url,
  };
}

function pagesUnder(nodes: ReadonlyArray<NavNode>, byUrl: ReadonlyMap<string, ManifestPage>): Array<IndexItem> {
  return nodes.flatMap((node): Array<IndexItem> => {
    if (node.type === "page") {
      const page = byUrl.get(node.url);

      return page === undefined ? [] : [itemOf(page)];
    }

    const index = node.url === undefined ? undefined : byUrl.get(node.url);

    return [...(index === undefined ? [] : [itemOf(index)]), ...pagesUnder(node.children, byUrl)];
  });
}

/**
 * The rows of a section's index: its loose pages first, then one group per subfolder, in `meta.json` order.
 *
 * @since 0.0.1
 */
export function sectionGroups(folder: NavFolder, pages: ReadonlyArray<ManifestPage>): Array<IndexGroup> {
  const byUrl = new Map(pages.map((page) => [page.url, page]));
  const loose = pagesUnder(
    folder.children.filter((node) => node.type === "page"),
    byUrl,
  );
  const groups = folder.children
    .filter((node): node is NavFolder => node.type === "folder")
    .map((child) => ({
      description: child.description,
      id: child.name,
      items: pagesUnder([child], byUrl),
      title: child.title,
    }));

  return loose.length > 0 ? [{ id: `${folder.name}-pages`, items: loose, label: folder.title }, ...groups] : groups;
}

/**
 * A section's own page body: every page under the section, grouped by subfolder, with a filter.
 *
 * @remarks
 * Rows come from each page's front matter through the manifest, so the index cannot drift from the pages it lists.
 *
 * @since 0.0.1
 */
export function SectionIndex(): JSX.Element | null {
  const { pathname } = useLocation();
  const url = pathname === "/" ? "/" : pathname.replace(/\/$/, "");
  const folder = findFolder(manifest.tree, url);

  if (folder === undefined) {
    return null;
  }

  const groups = sectionGroups(folder, manifest.pages);
  const hasApis = groups.some((group) => group.items.some((item) => (item.chips ?? []).length > 0));
  const plural = folder.title.toLowerCase();
  const singular = plural.replace(/s$/, "");

  return (
    <FilteredIndex
      caption={
        <>
          From each page’s front matter, in <code className={CAPTION_CODE_CLASS}>meta.json</code> order
        </>
      }
      groups={groups}
      label={`Filter ${plural}`}
      noun={[singular, plural]}
      placeholder={hasApis ? "Title or API, like scoped" : "Title or word"}
    />
  );
}
