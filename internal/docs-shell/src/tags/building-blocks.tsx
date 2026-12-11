import { Link } from "@tanstack/react-router";
import { ArrowRightIcon } from "lucide-react";
import type { JSX, ReactNode } from "react";

import { API_PATH, BUILDING_BLOCKS_CATEGORY, apiCategoryId } from "#api-loader";
import { INLINE_CODE_CLASS } from "#code-styles";
import { camelName, listOf, spokenName, subpathNames } from "#package-facts";
import { ownPackageFacts } from "#site-config";
import { useSite } from "#site-context";
import type { SectionParts } from "#tags/section";

/**
 * How many hooks the hooks column names before it counts the rest.
 */
const NAMED_HOOKS = 4;

function Code({ children }: { readonly children: ReactNode }): JSX.Element {
  return <code className={INLINE_CODE_CLASS}>{children}</code>;
}

function Column({ children, title }: { readonly children: ReactNode; readonly title: string }): JSX.Element {
  return (
    <div className="flex flex-col gap-2 border-t-2 border-foreground pt-4">
      <h3 className="text-sm font-medium">{title}</h3>
      <p className="text-sm text-muted-foreground">{children}</p>
    </div>
  );
}

function plural(count: number, one: string, many: string): string {
  return `${String(count)} ${count === 1 ? one : many}`;
}

/**
 * The building blocks a package exports beside its components, one column each: its hooks, its variant functions and
 * its primitives, counted and named from `package.json#exports`; nothing for a package that exports none.
 */
function BuildingBlocksBody(): JSX.Element | null {
  const { config } = useSite();
  const own = ownPackageFacts(config.id);
  const exports = own?.exports ?? [];
  const hooks = subpathNames(exports, "hooks").map(camelName);
  const variants = subpathNames(exports, "variants");
  const primitives = subpathNames(exports, "primitives").map(spokenName);

  if (hooks.length + variants.length + primitives.length === 0) {
    return null;
  }

  const shownHooks = hooks.slice(0, NAMED_HOOKS);
  const variant = variants.includes("button") ? "button" : variants[0];

  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,240px),1fr))] gap-6">
      {hooks.length === 0 ? null : (
        <Column title={plural(hooks.length, "hook", "hooks")}>
          {shownHooks.map((hook, index) => (
            <span key={hook}>
              <Code>{hook}</Code>
              {index < shownHooks.length - 1 ? ", " : null}
            </span>
          ))}
          {hooks.length > shownHooks.length ? ` and ${String(hooks.length - shownHooks.length)} more.` : "."}
        </Column>
      )}
      {variant === undefined ? null : (
        <Column title={plural(variants.length, "variant function", "variant functions")}>
          Style your own element like a component: <Code>{`${camelName(variant)}Variants()`}</Code>, merged through{" "}
          <Code>cn()</Code>.
        </Column>
      )}
      {primitives.length === 0 ? null : (
        <Column title={plural(primitives.length, "primitive", "primitives")}>
          Unstyled behaviour under the components: {listOf(primitives)}.
        </Column>
      )}
    </div>
  );
}

/**
 * The section header's link to the building blocks' group on the API overview, on a site with an API tab.
 */
function BuildingBlocksLink(): JSX.Element | null {
  const { config } = useSite();
  // The tab's own `url`, not `API_PATH`: a link typed as `/api` fails `tsc` in a site, like the hub, with no API route.
  const apiTab = config.tabs.find((tab) => tab.url === API_PATH);

  return apiTab === undefined ? null : (
    <Link
      className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline hover:underline-offset-4 max-md:min-h-11"
      hash={apiCategoryId(BUILDING_BLOCKS_CATEGORY)}
      to={apiTab.url}
    >
      {BUILDING_BLOCKS_CATEGORY}
      <ArrowRightIcon aria-hidden className="size-3.5 rtl:-scale-x-100" />
    </Link>
  );
}

/**
 * The building blocks a package exports beside its components, with a link to their group on the API overview in the
 * section's header.
 */
export const BuildingBlocks: (() => JSX.Element | null) & SectionParts = Object.assign(BuildingBlocksBody, {
  headerEnd: BuildingBlocksLink,
});
