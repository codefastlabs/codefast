import { apiIndex } from "virtual:docs-api/index";

import { API_PATH } from "#data/api-loader";

function kebab(name: string): string {
  return name
    .replaceAll(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replaceAll(/[^A-Za-z0-9]+/g, "-")
    .replaceAll(/^-|-$/g, "")
    .toLowerCase();
}

/**
 * The heading id of each export on one API page, in page order: kebab-case (`ContainerOptions` → `container-options`),
 * with `-2`, `-3` on names that differ only in case, such as `Token` and `token`.
 *
 * @since 0.0.1
 */
export function apiAnchors(names: ReadonlyArray<string>): ReadonlyMap<string, string> {
  const anchors = new Map<string, string>();
  const used = new Map<string, number>();

  for (const name of names) {
    const base = kebab(name) || "symbol";
    const count = (used.get(base) ?? 0) + 1;

    used.set(base, count);
    anchors.set(name, count === 1 ? base : `${base}-${String(count)}`);
  }

  return anchors;
}

/**
 * Where a `{@link}` target points: an export's heading on its API page, or `undefined` when the reference does not
 * name an export.
 *
 * @since 0.0.1
 */
export function apiHref(target: string): string | undefined {
  const name = target.split(".")[0] ?? target;

  for (const category of apiIndex?.categories ?? []) {
    for (const page of category.pages) {
      if (page.exports.includes(name)) {
        return `${API_PATH}/${page.slug}#${apiAnchors(page.exports).get(name) ?? ""}`;
      }
    }
  }

  return undefined;
}
