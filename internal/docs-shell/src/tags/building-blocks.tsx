import type { TagProps } from "@internal/docs-content/vocabulary";
import { ArrowRightIcon } from "lucide-react";
import type { JSX, ReactNode } from "react";

import { API_PATH, apiCategoryId } from "#api-loader";
import { BUILDING_BLOCKS_CATEGORY } from "#component-catalog";
import { INLINE_CODE_CLASS } from "#components/code/code-styles";
import { SiteLink } from "#components/site-link";
import { camelName, countWord, spokenName, subpathNames } from "#package-facts";
import { ownPackageFacts } from "#site-config";
import { useSite } from "#site-context";
import type { SectionParts } from "#tags/section";

/**
 * Props for {@link BuildingBlocks}.
 *
 * @since 0.0.1
 */
export interface BuildingBlocksProps extends TagProps<"BuildingBlocks"> {
  readonly children?: ReactNode;
}

/**
 * How many hooks the hooks column names before it counts the rest.
 */
const NAMED_HOOKS = 4;

function Code({ children }: { readonly children: ReactNode }): JSX.Element {
  return <code className={INLINE_CODE_CLASS}>{children}</code>;
}

function Column({ children, title }: { readonly children: ReactNode; readonly title: string }): JSX.Element {
  return (
    <div className="flex flex-col gap-2 border-t-2 border-foreground/15 pt-4">
      <h3 className="text-sm font-medium">{title}</h3>
      <p className="text-sm text-muted-foreground">{children}</p>
    </div>
  );
}

function plural(count: number, one: string, many: string): string {
  return `${String(count)} ${count === 1 ? one : many}`;
}

/**
 * The names a page lists in a comma-separated prop, each checked against the ones the package exports.
 *
 * @throws Error naming the prop and the first name the package does not export.
 *
 * @since 0.0.1
 */
export function pickNames(list: string, known: ReadonlyArray<string>, prop: string): Array<string> {
  const names = list
    .split(",")
    .map((name) => name.trim())
    .filter((name) => name !== "");
  const unknown = names.find((name) => !known.includes(name));

  if (unknown !== undefined) {
    throw new Error(`BuildingBlocks ${prop}: the package exports no "${unknown}"`);
  }

  return names;
}

/**
 * What follows the hook at `index` of `shown`: a comma, " and " before the last when none are hidden, nothing after the
 * last.
 */
function hookSeparator(index: number, shown: number, hidden: number): string {
  if (index === shown - 1) {
    return "";
  }

  return index === shown - 2 && hidden === 0 ? " and " : ", ";
}

/**
 * The primitives in the order a page names them, which must name each one the package exports exactly once; the
 * package's order without a pick.
 *
 * @throws Error when the pick leaves a primitive out or names one twice.
 *
 * @since 0.0.1
 */
export function orderPrimitives(primitives: ReadonlyArray<string>, pick: string | undefined): Array<string> {
  if (pick === undefined) {
    return [...primitives];
  }

  const ordered = pickNames(pick, primitives, "primitives");

  if (new Set(ordered).size !== primitives.length || ordered.length !== primitives.length) {
    throw new Error(`BuildingBlocks primitives: name each of ${primitives.join(", ")} once`);
  }

  return ordered;
}

/**
 * The building blocks a package exports beside its components, one column each: its hooks, its variant functions and
 * its primitives, counted and named from `package.json#exports`, then the page's note under them; nothing for a package
 * that exports none.
 *
 * @remarks
 * A page picks which hooks the column names (`hooks`, the rest counted) and the order of the primitives
 * (`primitives`); every name must be one the package exports, so a renamed export fails the build.
 */
function BuildingBlocksBody({
  children,
  hooks: hookPick,
  primitives: primitivePick,
}: BuildingBlocksProps): JSX.Element | null {
  const { config } = useSite();
  const own = ownPackageFacts(config.id);
  const exports = own?.exports ?? [];
  const hooks = subpathNames(exports, "hooks").map(camelName);
  const variants = subpathNames(exports, "variants");
  const primitiveNames = subpathNames(exports, "primitives");

  if (hooks.length + variants.length + primitiveNames.length === 0) {
    return null;
  }

  const shownHooks = hookPick === undefined ? hooks.slice(0, NAMED_HOOKS) : pickNames(hookPick, hooks, "hooks");
  const primitives = orderPrimitives(primitiveNames, primitivePick).map(spokenName);
  const variant = variants.includes("button") ? "button" : variants[0];
  const hiddenHooks = hooks.length - shownHooks.length;

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,240px),1fr))] gap-6">
        {hooks.length === 0 ? null : (
          <Column title={plural(hooks.length, "hook", "hooks")}>
            {shownHooks.map((hook, index) => (
              <span key={hook}>
                <Code>{hook}</Code>
                {hookSeparator(index, shownHooks.length, hiddenHooks)}
              </span>
            ))}
            {hiddenHooks > 0 ? ` and ${countWord(hiddenHooks)} more.` : "."}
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
            Unstyled behaviour under the components: {primitives.join(", ")}.
          </Column>
        )}
      </div>
      {children === undefined ? null : (
        <div className="text-sm text-muted-foreground [&_code]:rounded-sm [&_code]:bg-muted [&_code]:px-1 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[0.875em] [&_p]:m-0">
          {children}
        </div>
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
    <SiteLink
      className="hit-area inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline hover:underline-offset-4"
      hash={apiCategoryId(BUILDING_BLOCKS_CATEGORY)}
      to={apiTab.url}
    >
      {BUILDING_BLOCKS_CATEGORY}
      <ArrowRightIcon aria-hidden className="size-3.5 rtl:-scale-x-100" />
    </SiteLink>
  );
}

/**
 * The building blocks a package exports beside its components, with a link to their group on the API overview in the
 * section's header.
 *
 * @since 0.0.1
 */
export const BuildingBlocks: ((props: BuildingBlocksProps) => JSX.Element | null) & SectionParts = Object.assign(
  BuildingBlocksBody,
  {
    headerEnd: BuildingBlocksLink,
  },
);
